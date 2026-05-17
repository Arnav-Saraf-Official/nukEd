import type { PwrState } from './pwrTypes.js';
import {
	FUEL_MASS,
	FUEL_CP,
	COOLANT_MASS,
	COOLANT_CP,
	H_CONV,
	K_SG,
	FEEDWATER_TEMP,
	SATURATION_TEMP,
	PRESSURE_NOMINAL
} from './pwrConstants.js';

// Clamp heat transfer coefficient to prevent excessive oscillation at low dt
function clampNumber(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Step thermal-hydraulics forward by dt seconds.
 * Returns an updated copy of the thermal-hydraulics fields.
 */
export function stepThermalHydraulics(
	state: PwrState,
	powerFraction: number,
	ratedPowerMW: number,
	dt: number
): Partial<PwrState> {
	const P_th = powerFraction * ratedPowerMW * 1e6; // convert MW → W

	// ── Fuel-to-coolant heat transfer ────────────────────────────────────
	const Q_fc = H_CONV * (state.fuelTempK - state.coolantTempK);

	// ── Steam generator heat removal ─────────────────────────────────────
	const Q_sg = K_SG * (state.coolantTempK - FEEDWATER_TEMP);
	const Q_sg_clamped = clampNumber(Q_sg, 0, P_th * 1.1 + 1e6);

	// ── Temperature derivatives ──────────────────────────────────────────
	const dT_fuel = ((P_th - Q_fc) / (FUEL_MASS * FUEL_CP)) * dt;
	const dT_coolant = ((Q_fc - Q_sg_clamped) / (COOLANT_MASS * COOLANT_CP)) * dt;

	let fuelTempK = state.fuelTempK + dT_fuel;
	let coolantTempK = state.coolantTempK + dT_coolant;

	// Clamp to physical range
	fuelTempK = clampNumber(fuelTempK, 560, 3100);
	coolantTempK = clampNumber(coolantTempK, 500, SATURATION_TEMP);

	// ── Void fraction ────────────────────────────────────────────────────
	let voidFraction = 0;
	if (coolantTempK >= SATURATION_TEMP - 5) {
		// Simple ramp from 5K below saturation
		voidFraction = clampNumber((coolantTempK - (SATURATION_TEMP - 5)) / 5, 0, 0.95);
	}

	// ── Pressure ─────────────────────────────────────────────────────────
	// Simplified: pressure stays near nominal, drops slightly with void, rises with temp
	const pTemp = (coolantTempK - 580) * 5000; // slight positive thermal expansion effect
	const pVoid = -voidFraction * 5e6; // void reduces pressure
	let coolantPressurePa = PRESSURE_NOMINAL + pTemp + pVoid;
	coolantPressurePa = clampNumber(coolantPressurePa, 10e6, 18e6);

	return { fuelTempK, coolantTempK, coolantPressurePa, voidFraction };
}
