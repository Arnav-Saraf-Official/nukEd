import type { PwrState, PwrConfig, ReactivityBreakdown, RodBankConfig, RodPositions } from './pwrTypes.js';
import {
	FUEL_PARAMS,
	BORON_WORTH_COEFF,
	XE135_WORTH,
	SM149_WORTH,
	FUEL_TEMP_REF,
	COOLANT_TEMP_REF
} from './pwrConstants.js';
import { xenonEquilibrium, samariumEquilibrium } from './pwrPoisoning.js';

// Rod S-curve worth
// Integral worth: S-curve with zero slope at ends, max at ~60% insertion
export function rodWorth(position: number, totalWorthPCM: number): number {
	if (position <= 0) return 0;
	if (position >= 1) return totalWorthPCM;
	return totalWorthPCM * Math.sin((Math.PI / 2) * position) ** 2;
}

// Total rod reactivity
export function totalRodReactivity(
	rodPositions: RodPositions,
	banks: RodBankConfig[]
): number {
	let total = 0;
	for (const bank of banks) {
		total += rodWorth(rodPositions[bank.id], bank.totalWorthPCM);
	}
	return total;
}

// Compute full reactivity balance
export function computeReactivity(
	state: PwrState,
	config: PwrConfig,
	sigmaF: number
): ReactivityBreakdown {
	const fuelParams = FUEL_PARAMS[config.fuel];

	// Rods
	const rods = totalRodReactivity(state.rodPositions, config.rodBanks);

	// Boron (ppm * coefficient)
	const boronRef = config.initialBoronPPM;
	const boron = BORON_WORTH_COEFF * (state.boronPPM - boronRef);

	// Doppler (fuel temp feedback)
	const doppler = fuelParams.dopplerCoeff * Math.log(state.fuelTempK / FUEL_TEMP_REF);

	// Moderator temperature
	const moderator = fuelParams.moderatorTempCoeff * (state.coolantTempK - COOLANT_TEMP_REF);

	// Xenon - scale by concentration relative to equilibrium at full power
	const xeneq = xenonEquilibrium(fuelParams.ratedFlux, sigmaF);
	const xenon = xeneq > 0 ? XE135_WORTH * (state.xenon135 / xeneq) : 0;

	// Samarium
	const smeq = samariumEquilibrium(fuelParams.ratedFlux, sigmaF);
	const samarium = smeq > 0 ? SM149_WORTH * (state.samarium149 / smeq) : 0;

	const total = rods + boron + doppler + moderator + xenon + samarium;

	return {
		rods: Math.round(rods * 10) / 10,
		boron: Math.round(boron * 10) / 10,
		doppler: Math.round(doppler * 10) / 10,
		moderator: Math.round(moderator * 10) / 10,
		xenon: Math.round(xenon * 10) / 10,
		samarium: Math.round(samarium * 10) / 10,
		total: Math.round(total * 10) / 10
	};
}

// Trip checking
export function checkTrips(
	state: PwrState,
	config: PwrConfig
): { tripped: boolean; reason: string } {
	const trips = config.trips;
	const powerPercent = state.n * 100;

	if (trips.highFlux.enabled && powerPercent > trips.highFlux.setpointPercent) {
		return { tripped: true, reason: `High flux: ${powerPercent.toFixed(0)}% > ${trips.highFlux.setpointPercent}%` };
	}
	if (trips.highFuelTemp.enabled && state.fuelTempK > trips.highFuelTemp.setpointK) {
		return { tripped: true, reason: `High fuel temp: ${state.fuelTempK.toFixed(0)}K > ${trips.highFuelTemp.setpointK}K` };
	}
	if (trips.highCoolantTemp.enabled && state.coolantTempK > trips.highCoolantTemp.setpointK) {
		return {
			tripped: true,
			reason: `High coolant temp: ${state.coolantTempK.toFixed(0)}K > ${trips.highCoolantTemp.setpointK}K`
		};
	}
	if (
		trips.lowCoolantPressure.enabled &&
		state.coolantPressurePa < trips.lowCoolantPressure.setpointPa
	) {
		return {
			tripped: true,
			reason: `Low pressure: ${(state.coolantPressurePa / 1e6).toFixed(1)}MPa < ${(trips.lowCoolantPressure.setpointPa / 1e6).toFixed(1)}MPa`
		};
	}

	return { tripped: false, reason: '' };
}

// Get fuel params helper
export function getFuelParams(fuel: string) {
	return FUEL_PARAMS[fuel] ?? FUEL_PARAMS['UO2_3.5%'];
}

// Advance rod positions during SCRAM.
// Moves all rods toward fully inserted (1.0) at scram speed.
export function stepScramRods(
	positions: RodPositions,
	scramSpeed: number,
	dt: number
): { shutdown: number; control: number; regulating: number; done: boolean } {
	const step = scramSpeed * dt;
	const shutdown = Math.min(1, positions.shutdown + step);
	const control = Math.min(1, positions.control + step);
	const regulating = Math.min(1, positions.regulating + step);

	const done = shutdown >= 1 && control >= 1 && regulating >= 1;
	return { shutdown, control, regulating, done };
}
