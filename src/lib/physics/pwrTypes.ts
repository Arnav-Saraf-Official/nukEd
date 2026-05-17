// ─── Fuel & Rod types ───────────────────────────────────────────────────
export type FuelType = 'UO2_2%' | 'UO2_3.5%' | 'UO2_5%' | 'MOX';
export type RodBankId = 'shutdown' | 'control' | 'regulating';

// ─── Delayed neutron group ──────────────────────────────────────────────
export interface DelayedGroup {
	beta: number; // fraction of total neutrons
	lambda: number; // decay constant (s^-1)
}

// ─── Fuel parameters ────────────────────────────────────────────────────
export interface FuelParams {
	label: string;
	betaEff: number; // effective delayed neutron fraction
	lambda: number; // prompt neutron generation time (s)
	dopplerCoeff: number; // pcm/K
	moderatorTempCoeff: number; // pcm/K
	voidCoeff: number; // pcm/void%
	ratedPowerMW: number;
	ratedFlux: number; // n/cm²/s at rated power
}

// ─── Rod bank config ────────────────────────────────────────────────────
export interface RodBankConfig {
	id: RodBankId;
	label: string;
	totalWorthPCM: number; // total reactivity worth fully inserted
	maxInsertSpeed: number; // fraction of travel per second
	position: number; // 0 = fully withdrawn, 1 = fully inserted
}

// ─── Trip config ────────────────────────────────────────────────────────
export interface TripConfig {
	highFlux: { enabled: boolean; setpointPercent: number }; // % rated power
	highFuelTemp: { enabled: boolean; setpointK: number };
	highCoolantTemp: { enabled: boolean; setpointK: number };
	lowCoolantPressure: { enabled: boolean; setpointPa: number };
}

// ─── Reactivity breakdown ───────────────────────────────────────────────
export interface ReactivityBreakdown {
	rods: number;
	boron: number;
	doppler: number;
	moderator: number;
	xenon: number;
	samarium: number;
	total: number;
}

// ─── Rod positions snapshot ─────────────────────────────────────────────
export interface RodPositions {
	shutdown: number;
	control: number;
	regulating: number;
}

// ─── Full physics state (sent every tick) ───────────────────────────────
export interface PwrState {
	time: number;
	// Neutronics
	n: number; // 1.0 = 100% rated power
	kEff: number;
	reactivity: number; // total reactivity (pcm)
	reactivityBreakdown: ReactivityBreakdown;
	reactorPeriod: number; // seconds (positive = supercritical)
	precursorConcentrations: [number, number, number, number, number, number];
	// Thermal-hydraulics
	fuelTempK: number;
	coolantTempK: number;
	coolantPressurePa: number;
	voidFraction: number;
	// Poisoning
	iodine135: number;
	xenon135: number;
	promethium149: number;
	samarium149: number;
	// Control
	boronPPM: number;
	rodPositions: RodPositions;
	isScrammed: boolean;
	isTripped: boolean;
	tripReason: string | null;
	// Burnup
	burnupMWdPerKg: number;
	// Derived
	fluxIntensity: number;
}

// ─── PWR Config (sent from main thread) ─────────────────────────────────
export interface PwrConfig {
	fuel: FuelType;
	initialPowerPercent: number;
	rodBanks: RodBankConfig[];
	trips: TripConfig;
	initialBoronPPM: number;
	physicsHz: number;
	timeScale: number;
}

// ─── Chart ring buffer ──────────────────────────────────────────────────
export interface ChartSeries {
	label: string;
	color: string;
	data: Float64Array;
	cursor: number;
	min: number;
	max: number;
}

// ─── Worker messages ────────────────────────────────────────────────────
export type MainToWorkerMessage =
	| { type: 'init'; payload: PwrConfig }
	| { type: 'config'; payload: Partial<PwrConfig> }
	| { type: 'setRods'; payload: { bank: RodBankId; position: number } }
	| { type: 'setBoron'; payload: { ppm: number } }
	| { type: 'scram' }
	| { type: 'resetTrip' }
	| { type: 'start' }
	| { type: 'pause' }
	| { type: 'reset' }
	| { type: 'setTimeScale'; payload: { factor: number } }
	| { type: 'toggleAutoScram' };

export type WorkerToMainMessage =
	| { type: 'tick'; payload: PwrState }
	| { type: 'trip'; payload: { reason: string } }
	| { type: 'scram_ack' };
