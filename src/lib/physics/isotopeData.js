/**
 * Isotope database with Z, N, element names, cross-sections, and fission probabilities.
 * Educational data only—not for production nuclear calculations.
 */

export const ELEMENTS = [
	{ z: 1, symbol: 'H', name: 'Hydrogen' },
	{ z: 2, symbol: 'He', name: 'Helium' },
	{ z: 6, symbol: 'C', name: 'Carbon' },
	{ z: 7, symbol: 'N', name: 'Nitrogen' },
	{ z: 8, symbol: 'O', name: 'Oxygen' },
	{ z: 26, symbol: 'Fe', name: 'Iron' },
	{ z: 29, symbol: 'Cu', name: 'Copper' },
	{ z: 50, symbol: 'Sn', name: 'Tin' },
	{ z: 82, symbol: 'Pb', name: 'Lead' },
	{ z: 92, symbol: 'U', name: 'Uranium' },
	{ z: 94, symbol: 'Pu', name: 'Plutonium' }
];

export const ISOTOPES = [
	// U-235: fissile
	{
		z: 92,
		n: 143,
		symbol: 'U',
		mass: 235,
		name: 'Uranium-235',
		fissile: true,
		sigma: 680,
		fissionProb: 0.85
	},
	// U-238: non-fissile
	{
		z: 92,
		n: 146,
		symbol: 'U',
		mass: 238,
		name: 'Uranium-238',
		fissile: false,
		sigma: 2.7,
		fissionProb: 0.0
	},
	// Pu-239: fissile
	{
		z: 94,
		n: 145,
		symbol: 'Pu',
		mass: 239,
		name: 'Plutonium-239',
		fissile: true,
		sigma: 742,
		fissionProb: 0.88
	},
	// Common moderators
	{
		z: 6,
		n: 6,
		symbol: 'C',
		mass: 12,
		name: 'Carbon-12',
		fissile: false,
		sigma: 3.5,
		fissionProb: 0.0
	},
	{
		z: 1,
		n: 0,
		symbol: 'H',
		mass: 1,
		name: 'Hydrogen-1',
		fissile: false,
		sigma: 82,
		fissionProb: 0.0
	},
	// Control rods
	{
		z: 25,
		n: 30,
		symbol: 'Mn',
		mass: 55,
		name: 'Manganese-55',
		fissile: false,
		sigma: 13.3,
		fissionProb: 0.0
	},
	{
		z: 5,
		n: 6,
		symbol: 'B',
		mass: 11,
		name: 'Boron-11',
		fissile: false,
		sigma: 767,
		fissionProb: 0.0
	}
];

export function getElementName(z) {
	const elem = ELEMENTS.find((e) => e.z === z);
	return elem?.name || `Z=${z}`;
}

export function getIsotope(z, n) {
	return ISOTOPES.find((iso) => iso.z === z && iso.n === n);
}

export function calculateFissionProb(z, n, temperature = 1.0) {
	const iso = getIsotope(z, n);
	if (!iso || !iso.fissile) return 0;
	// Simple thermal model: higher temp slightly increases fission prob for fissile
	return Math.min(iso.fissionProb * (1 + temperature * 0.1), 1.0);
}

export function calculateCrossSection(z, n, temperature = 1.0) {
	const iso = getIsotope(z, n);
	if (!iso) return 0;
	// Simplistic: cross-section inversely proportional to sqrt(temperature/velocity)
	return Math.max(iso.sigma / Math.sqrt(temperature || 1), 0.1);
}

export const PRESETS = {
	subcritical: {
		fuelIsotope: { z: 92, n: 146 }, // U-238 (non-fissile)
		temperature: 0.5,
		moderation: 0.3,
		fuelRatio: 0.2,
		neutronCount: 50
	},
	critical: {
		fuelIsotope: { z: 92, n: 143 }, // U-235
		temperature: 0.8,
		moderation: 0.7,
		fuelRatio: 0.6,
		neutronCount: 100
	},
	supercritical: {
		fuelIsotope: { z: 92, n: 143 }, // U-235
		temperature: 1.2,
		moderation: 0.9,
		fuelRatio: 0.9,
		neutronCount: 200
	}
};
