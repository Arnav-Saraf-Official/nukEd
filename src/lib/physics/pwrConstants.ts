import type { DelayedGroup, FuelParams } from './pwrTypes.js';

// ─── 6-group delayed neutron data (U-235 thermal fission) ──────────────
// beta fractions and decay constants from ENDF/B-VIII.0
export const DELAYED_GROUPS: DelayedGroup[] = [
	{ beta: 0.000266, lambda: 0.0127 },
	{ beta: 0.001491, lambda: 0.0317 },
	{ beta: 0.001316, lambda: 0.115 },
	{ beta: 0.002849, lambda: 0.311 },
	{ beta: 0.000896, lambda: 1.4 },
	{ beta: 0.000182, lambda: 3.87 }
];

export const BETA_TOTAL = DELAYED_GROUPS.reduce((s, g) => s + g.beta, 0); // ~0.007

// ─── Prompt neutron generation time for U-235 PWR ──────────────────────
export const LAMBDA_U235 = 2.0e-5; // seconds

// ─── Fuel parameter tables ─────────────────────────────────────────────
export const FUEL_PARAMS: Record<string, FuelParams> = {
	'UO2_2%': {
		label: 'UO₂ (2% enriched)',
		betaEff: 0.0065,
		lambda: 2.0e-5,
		dopplerCoeff: -2.5,
		moderatorTempCoeff: -30,
		voidCoeff: -100,
		ratedPowerMW: 3400,
		ratedFlux: 3.5e13
	},
	'UO2_3.5%': {
		label: 'UO₂ (3.5% enriched)',
		betaEff: 0.0065,
		lambda: 2.0e-5,
		dopplerCoeff: -3.0,
		moderatorTempCoeff: -25,
		voidCoeff: -100,
		ratedPowerMW: 3400,
		ratedFlux: 3.8e13
	},
	'UO2_5%': {
		label: 'UO₂ (5% enriched)',
		betaEff: 0.0065,
		lambda: 2.0e-5,
		dopplerCoeff: -3.5,
		moderatorTempCoeff: -20,
		voidCoeff: -100,
		ratedPowerMW: 3400,
		ratedFlux: 4.2e13
	},
	MOX: {
		label: 'MOX (PuO₂-UO₂)',
		betaEff: 0.0035,
		lambda: 1.0e-5,
		dopplerCoeff: -2.0,
		moderatorTempCoeff: -15,
		voidCoeff: -80,
		ratedPowerMW: 3400,
		ratedFlux: 3.6e13
	}
};

// ─── Boron worth coefficient ────────────────────────────────────────────
export const BORON_WORTH_COEFF = -8.5; // pcm/ppm

// ─── Xenon-135 constants ─────────────────────────────────────────────────
export const I135_YIELD = 0.0639; // cumulative fission yield
export const XE135_YIELD = 0.00228; // direct fission yield
export const I135_DECAY = 2.93e-5; // s^-1 (half-life 6.57h)
export const XE135_DECAY = 2.12e-5; // s^-1 (half-life 9.14h)
export const XE135_SIGMA = 2.72e-18; // cm² microscopic absorption XS at thermal
export const XE135_WORTH = -2800; // pcm at equilibrium (full power)

// ─── Samarium-149 constants ─────────────────────────────────────────────
export const PM149_YIELD = 0.0108; // cumulative fission yield
export const PM149_DECAY = 3.56e-6; // s^-1 (half-life 53.1h)
export const SM149_SIGMA = 4.0e-20; // cm² microscopic absorption XS (small)
export const SM149_WORTH = -700; // pcm at equilibrium

// ─── Thermal-hydraulics constants ───────────────────────────────────────
export const FUEL_MASS = 120_000; // kg (approximate for large PWR)
export const FUEL_CP = 300; // J/(kg·K)
export const COOLANT_MASS = 250_000; // kg (primary loop)
export const COOLANT_CP = 5500; // J/(kg·K) — water at ~300°C
export const H_CONV = 1.2e7; // W/K — fuel-to-coolant heat transfer coeff
export const K_SG = 40e6; // W/K — steam generator heat removal coeff (≈3.4GW at rated ΔT)
export const FEEDWATER_TEMP = 500; // K (~227°C)

export const FUEL_TEMP_REF = 950; // K — reference for Doppler feedback
export const COOLANT_TEMP_REF = 580; // K — reference for moderator feedback
export const PRESSURE_NOMINAL = 15.5e6; // Pa (155 bar)
export const PRESSURE_MAX = 17.2e6; // Pa (172 bar) — pressurizer safety
export const SATURATION_TEMP = 618; // K at 155 bar (approximate)

// ─── Rod S-curve parameter ──────────────────────────────────────────────
// rho(h) = W_total * sin²(π/2 * (1 - h))
// where h = insertion fraction (0=withdrawn, 1=inserted)

// ─── SCRAM settings ─────────────────────────────────────────────────────
export const SCRAM_INSERT_SPEED = 3.0; // fraction/second (full insertion in ~0.33s)
export const SCRAM_TRIP_DELAY = 0.1; // seconds before rods start moving

// ─── Default trip setpoints ─────────────────────────────────────────────
export const DEFAULT_TRIP_HIGH_FLUX = 120; // % rated power
export const DEFAULT_TRIP_FUEL_TEMP = 2800; // K (UO2 melting ~3100 K)
export const DEFAULT_TRIP_COOLANT_TEMP = 620; // K
export const DEFAULT_TRIP_COOLANT_PRESSURE = 13.0e6; // Pa (130 bar)

// ─── Physics tick constants ─────────────────────────────────────────────
export const DEFAULT_PHYSICS_HZ = 20;
export const MAX_SIMULATED_DAYS = 7;
