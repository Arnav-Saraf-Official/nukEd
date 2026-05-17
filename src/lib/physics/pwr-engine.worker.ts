import type { PwrState, PwrConfig, ReactivityBreakdown, MainToWorkerMessage, WorkerToMainMessage } from './pwrTypes.js';
import { stepKinetics, stepKineticsInhour, equilibriumPrecursors } from './pwrKinetics.js';
import { stepThermalHydraulics } from './pwrThermalHydraulics.js';
import { stepPoisoning } from './pwrPoisoning.js';
import { computeReactivity, checkTrips, stepScramRods, getFuelParams } from './pwrControl.js';
import {
	FUEL_PARAMS,
	BETA_TOTAL,
	LAMBDA_U235,
	DELAYED_GROUPS,
	SCRAM_INSERT_SPEED,
	DEFAULT_PHYSICS_HZ,
	DEFAULT_TRIP_HIGH_FLUX,
	DEFAULT_TRIP_FUEL_TEMP,
	DEFAULT_TRIP_COOLANT_TEMP,
	DEFAULT_TRIP_COOLANT_PRESSURE
} from './pwrConstants.js';

// Macroscopic fission cross section (cm^-1) — typical PWR
const SIGMA_F = 0.1;

// ─── Default rod banks ──────────────────────────────────────────────────
function defaultRodBanks() {
	return [
		{ id: 'shutdown' as const, label: 'Shutdown', totalWorthPCM: -8000, maxInsertSpeed: SCRAM_INSERT_SPEED, position: 0.0 },
		{ id: 'control' as const, label: 'Control', totalWorthPCM: -3000, maxInsertSpeed: 0.5, position: 0.08 },
		{ id: 'regulating' as const, label: 'Regulating', totalWorthPCM: -800, maxInsertSpeed: 0.8, position: 0.15 }
	];
}

function defaultTrips() {
	return {
		highFlux: { enabled: true, setpointPercent: DEFAULT_TRIP_HIGH_FLUX },
		highFuelTemp: { enabled: true, setpointK: DEFAULT_TRIP_FUEL_TEMP },
		highCoolantTemp: { enabled: true, setpointK: DEFAULT_TRIP_COOLANT_TEMP },
		lowCoolantPressure: { enabled: true, setpointPa: DEFAULT_TRIP_COOLANT_PRESSURE }
	};
}

function defaultConfig(): PwrConfig {
	return {
		fuel: 'UO2_3.5%',
		initialPowerPercent: 100,
		rodBanks: defaultRodBanks(),
		trips: defaultTrips(),
		initialBoronPPM: 1000,
		physicsHz: DEFAULT_PHYSICS_HZ,
		timeScale: 1
	};
}

function createInitialState(config: PwrConfig): PwrState {
	const fuelParams = FUEL_PARAMS[config.fuel];
	const n = config.initialPowerPercent / 100;
	const C = equilibriumPrecursors(n, { Lambda: fuelParams.lambda, groups: DELAYED_GROUPS });

	return {
		time: 0,
		n,
		kEff: 1.0,
		reactivity: 0,
		reactivityBreakdown: { rods: 0, boron: 0, doppler: 0, moderator: 0, xenon: 0, samarium: 0, total: 0 },
		reactorPeriod: Infinity,
		precursorConcentrations: C as [number, number, number, number, number, number],
		fuelTempK: 950,
		coolantTempK: 580,
		coolantPressurePa: 15.5e6,
		voidFraction: 0,
		iodine135: 0,
		xenon135: 0,
		promethium149: 0,
		samarium149: 0,
		boronPPM: config.initialBoronPPM,
		rodPositions: {
			shutdown: config.rodBanks[0]?.position ?? 0,
			control: config.rodBanks[1]?.position ?? 0.5,
			regulating: config.rodBanks[2]?.position ?? 0.5
		},
		isScrammed: false,
		isTripped: false,
		tripReason: null,
		burnupMWdPerKg: 0,
		fluxIntensity: 0
	};
}

// ─── Worker state ────────────────────────────────────────────────────────
let config: PwrConfig = defaultConfig();
let state: PwrState = createInitialState(config);
let tickInterval: ReturnType<typeof setInterval> | null = null;
let scrAmInProgress = false;

// ─── Tick ────────────────────────────────────────────────────────────────
// Maximum sub-step for thermal stability (fuel time constant ~3s).
// Euler integration stable for dt < 2*tau, so keep sub-step ≤ 0.3s.
const MAX_SUB_DT = 0.3;

function tick() {
	const fuelParams = FUEL_PARAMS[config.fuel];
	const dt = (1 / config.physicsHz) * config.timeScale; // simulated seconds per tick
	const params = { Lambda: fuelParams.lambda, groups: DELAYED_GROUPS };

	// Sub-step the tick to keep all processes coupled and numerically stable.
	// This replaces the old >10x quasi-static hack — works at ALL time scales.
	const nSubs = Math.max(1, Math.ceil(dt / MAX_SUB_DT));
	const subDt = dt / nSubs;

	for (let s = 0; s < nSubs; s++) {
		// ── SCRAM rod stepping (proportional per sub-step) ─────────────────
		if (scrAmInProgress) {
			const result = stepScramRods(state.rodPositions, SCRAM_INSERT_SPEED, subDt);
			state.rodPositions = { shutdown: result.shutdown, control: result.control, regulating: result.regulating };
			state.boronPPM = Math.min(2500, state.boronPPM + 50 * subDt);
			if (result.done) scrAmInProgress = false;
		}

		// ── Reactivity balance ─────────────────────────────────────────────
		const breakdown = computeReactivity(state, config, SIGMA_F);
		const rho = breakdown.total / 1e5; // pcm → delta-k
		// Store breakdown from last sub-step (most representative of final state)
		if (s === nSubs - 1) {
			state.reactivityBreakdown = breakdown;
			state.reactivity = breakdown.total;
		}

		// ── Neutron kinetics ───────────────────────────────────────────────
		// Use inhour-based solver for large sub-steps, semi-implicit for small.
		let kinResult: { n: number; C: number[]; period: number };
		if (subDt > 0.08) {
			kinResult = stepKineticsInhour(
				state.n, [...state.precursorConcentrations], rho, subDt, params
			);
		} else {
			kinResult = stepKinetics(
				state.n, [...state.precursorConcentrations], rho, subDt, params
			);
		}
		state.n = kinResult.n;
		state.precursorConcentrations = kinResult.C as [number, number, number, number, number, number];
		if (s === nSubs - 1) {
			state.kEff = 1 / (1 - rho);
			state.reactorPeriod = kinResult.period;
		}

		// ── Thermal-hydraulics ─────────────────────────────────────────────
		const thUpdate = stepThermalHydraulics(state, state.n, fuelParams.ratedPowerMW, subDt);
		state.fuelTempK = thUpdate.fuelTempK ?? state.fuelTempK;
		state.coolantTempK = thUpdate.coolantTempK ?? state.coolantTempK;
		state.coolantPressurePa = thUpdate.coolantPressurePa ?? state.coolantPressurePa;
		state.voidFraction = thUpdate.voidFraction ?? state.voidFraction;

		// ── Poisoning ──────────────────────────────────────────────────────
		const flux = state.n * fuelParams.ratedFlux;
		const poisonUpdate = stepPoisoning(state, flux, SIGMA_F, subDt);
		state.iodine135 = poisonUpdate.iodine135 ?? state.iodine135;
		state.xenon135 = poisonUpdate.xenon135 ?? state.xenon135;
		state.promethium149 = poisonUpdate.promethium149 ?? state.promethium149;
		state.samarium149 = poisonUpdate.samarium149 ?? state.samarium149;

		// ── Burnup ─────────────────────────────────────────────────────────
		state.burnupMWdPerKg += (state.n * fuelParams.ratedPowerMW * subDt) / (3600 * 24 * 100);

		// ── Advance time per sub-step ──────────────────────────────────────
		state.time += subDt;
	}

	// ── Post-sub-step: derived values & safety checks ──────────────────────
	state.fluxIntensity = clamp(state.n / 1.5, 0, 1);

	// Check trips (only if not already tripped/scrammed)
	if (!state.isTripped && !state.isScrammed) {
		const tripResult = checkTrips(state, config);
		if (tripResult.tripped) {
			state.isTripped = true;
			state.tripReason = tripResult.reason;
			scrAmInProgress = true;
			state.isScrammed = true;
			postMsg({ type: 'trip', payload: { reason: tripResult.reason } });
		}
	}

	// Post snapshot
	postMsg({ type: 'tick', payload: cloneState(state) });
}

// ─── Message handler ────────────────────────────────────────────────────
self.onmessage = (e: MessageEvent<MainToWorkerMessage>) => {
	const msg = e.data;

	switch (msg.type) {
		case 'init':
			config = { ...defaultConfig(), ...msg.payload };
			syncRodBanksFromConfig();
			state = createInitialState(config);
			break;

		case 'config':
			config = { ...config, ...msg.payload };
			syncRodBanksFromConfig();
			state = createInitialState(config);
			break;

		case 'setRods': {
			const { bank, position } = msg.payload;
			const idx = config.rodBanks.findIndex((b) => b.id === bank);
			if (idx >= 0) {
				config.rodBanks[idx].position = clamp(position, 0, 1);
				state.rodPositions[bank] = config.rodBanks[idx].position;
			}
			break;
		}

		case 'setBoron':
			state.boronPPM = clamp(msg.payload.ppm, 0, 2500);
			break;

		case 'scram':
			if (!state.isScrammed) {
				state.isScrammed = true;
				scrAmInProgress = true;
				postMsg({ type: 'scram_ack' });
			}
			break;

		case 'resetTrip':
			state.isTripped = false;
			state.tripReason = null;
			state.isScrammed = false;
			scrAmInProgress = false;
			break;

		case 'start':
			if (!tickInterval) {
				tickInterval = setInterval(tick, 1000 / config.physicsHz);
			}
			break;

		case 'pause':
			if (tickInterval) {
				clearInterval(tickInterval);
				tickInterval = null;
			}
			break;

		case 'reset':
			if (tickInterval) {
				clearInterval(tickInterval);
				tickInterval = null;
			}
			scrAmInProgress = false;
			state = createInitialState(config);
			// Post immediate snapshot so UI can update
			postMsg({ type: 'tick', payload: cloneState(state) });
			break;

		case 'setTimeScale':
			config.timeScale = clamp(msg.payload.factor, 1, 1000);
			// Restart interval at correct rate if running
			if (tickInterval) {
				clearInterval(tickInterval);
				tickInterval = setInterval(tick, 1000 / config.physicsHz);
			}
			break;

		case 'toggleAutoScram': {
			const allEnabled = config.trips.highFlux.enabled &&
				config.trips.highFuelTemp.enabled &&
				config.trips.highCoolantTemp.enabled &&
				config.trips.lowCoolantPressure.enabled;
			const v = !allEnabled;
			config.trips.highFlux.enabled = v;
			config.trips.highFuelTemp.enabled = v;
			config.trips.highCoolantTemp.enabled = v;
			config.trips.lowCoolantPressure.enabled = v;
			break;
		}
	}
};

// ─── Helpers ─────────────────────────────────────────────────────────────
function clamp(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

function syncRodBanksFromConfig() {
	for (const bank of config.rodBanks) {
		state.rodPositions[bank.id] = bank.position;
	}
}

function cloneState(s: PwrState): PwrState {
	return {
		...s,
		reactivityBreakdown: { ...s.reactivityBreakdown },
		rodPositions: { ...s.rodPositions },
		precursorConcentrations: [...s.precursorConcentrations] as [
			number, number, number, number, number, number
		]
	};
}

function postMsg(msg: WorkerToMainMessage) {
	self.postMessage(msg);
}
