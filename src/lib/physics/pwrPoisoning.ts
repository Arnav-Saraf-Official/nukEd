import type { PwrState } from './pwrTypes.js';
import {
	I135_YIELD,
	I135_DECAY,
	XE135_YIELD,
	XE135_DECAY,
	XE135_SIGMA,
	PM149_YIELD,
	PM149_DECAY,
	SM149_SIGMA
} from './pwrConstants.js';

/**
 * Step fission product poisoning by dt seconds.
 * flux = current neutron flux (n/cm²/s, proportional to power)
 * sigma_f = macroscopic fission cross section (cm⁻¹, ~0.1 for PWR)
 */
export function stepPoisoning(
	state: PwrState,
	flux: number,
	sigmaF: number,
	dt: number
): Partial<PwrState> {
	const fissionRate = sigmaF * flux;

	// ── I-135 → Xe-135 → Cs-135 ─────────────────────────────────────────
	const dI = (I135_YIELD * fissionRate - I135_DECAY * state.iodine135) * dt;
	const dXe =
		(XE135_YIELD * fissionRate +
			I135_DECAY * state.iodine135 -
			XE135_DECAY * state.xenon135 -
			XE135_SIGMA * state.xenon135 * flux) *
		dt;

	let iodine135 = state.iodine135 + dI;
	let xenon135 = state.xenon135 + dXe;

	// Clamp to non-negative
	if (iodine135 < 0) iodine135 = 0;
	if (xenon135 < 0) xenon135 = 0;

	// ── Pm-149 → Sm-149 ─────────────────────────────────────────────────
	const dPm = (PM149_YIELD * fissionRate - PM149_DECAY * state.promethium149) * dt;
	const dSm =
		(PM149_DECAY * state.promethium149 - SM149_SIGMA * state.samarium149 * flux) * dt;

	let promethium149 = state.promethium149 + dPm;
	let samarium149 = state.samarium149 + dSm;

	if (promethium149 < 0) promethium149 = 0;
	if (samarium149 < 0) samarium149 = 0;

	return { iodine135, xenon135, promethium149, samarium149 };
}

/**
 * Compute equilibrium xenon concentration for a given flux level.
 * Returns the atom density (same normalized units as state).
 */
export function xenonEquilibrium(flux: number, sigmaF: number): number {
	const fissionRate = sigmaF * flux;
	const totalYield = I135_YIELD + XE135_YIELD;
	return (totalYield * fissionRate) / (XE135_DECAY + XE135_SIGMA * flux);
}

/**
 * Compute equilibrium samarium concentration for a given flux level.
 */
export function samariumEquilibrium(flux: number, sigmaF: number): number {
	const fissionRate = sigmaF * flux;
	return (PM149_YIELD * fissionRate) / (SM149_SIGMA * flux);
}
