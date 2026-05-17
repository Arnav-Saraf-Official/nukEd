// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
interface IsotopeData {
	name: string;
	fissile: boolean;
	fissionProb: number;
	color: string;
	type: 'fuel' | 'absorber' | 'product';
}

interface Atom {
	id: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	isotope: string;
	radius: number;
	pulseT: number;
	lifetime: number;
}

interface Neutron {
	id: number;
	x: number;
	y: number;
	vx: number;
	vy: number;
	energy: 'fast' | 'thermal';
	trail: { x: number; y: number }[];
	alive: boolean;
}

// ─────────────────────────────────────────────────────────────
// Isotopes (stabilized behavior)
// ─────────────────────────────────────────────────────────────
const ISOTOPES: Record<string, IsotopeData> = {
	U235: { name: 'Uranium-235', fissile: true, fissionProb: 0.9, color: '#ff8c00', type: 'fuel' },
	U238: { name: 'Uranium-238', fissile: false, fissionProb: 0.02, color: '#8b6914', type: 'fuel' },
	Pu239: { name: 'Plutonium-239', fissile: true, fissionProb: 0.92, color: '#a855f7', type: 'fuel' },

	B11: { name: 'Boron-11', fissile: false, fissionProb: 0, color: '#f43f5e', type: 'absorber' },
	C12: { name: 'Carbon-12', fissile: false, fissionProb: 0, color: '#4b5563', type: 'absorber' },

	Ba141: { name: 'Barium-141', fissile: false, fissionProb: 0, color: '#22d3ee', type: 'product' },
	Kr92: { name: 'Krypton-92', fissile: false, fissionProb: 0, color: '#4ade80', type: 'product' }
};

// ─────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────
let config = {
	fuel: 'U235',
	absorber: 'B11',
	fuelCount: 80,
	absorberCount: 10,
	temperature: 1.0,
	canvasW: 900,
	canvasH: 600
};

// ─────────────────────────────────────────────────────────────
// State
// ─────────────────────────────────────────────────────────────
let atoms: Atom[] = [];
let neutrons: Neutron[] = [];
let idCounter = 0;

let running = false;
let tickId: any;

// k-eff
let keff = 0.5;
let windowProduced = 0;
let windowConsumed = 0;
let windowTick = 0;

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────
const ATOM_RADIUS = 12;
const NEUTRON_FAST_SPEED = 3.2;
const NEUTRON_THERMAL_SPEED = 1.4;

const TRAIL_MAX = 20;
const NEUTRON_MAX = 3000;
const PRODUCT_MAX = 100;

// ─────────────────────────────────────────────────────────────
// Utils
// ─────────────────────────────────────────────────────────────
const rand = (a: number, b: number) => Math.random() * (b - a) + a;
const uid = () => ++idCounter;

function dist2(a: any, b: any) {
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	return dx * dx + dy * dy;
}

function randomDir() {
	const a = Math.random() * Math.PI * 2;
	return { vx: Math.cos(a), vy: Math.sin(a) };
}

// ─────────────────────────────────────────────────────────────
// Factories
// ─────────────────────────────────────────────────────────────
function makeNeutron(
	x: number,
	y: number,
	energy: 'fast' | 'thermal' = 'fast',
	dirOverride?: { vx: number; vy: number }
): Neutron {
	const dir = dirOverride ?? randomDir();
	const speed = energy === 'fast' ? NEUTRON_FAST_SPEED : NEUTRON_THERMAL_SPEED;

	return {
		id: uid(),
		x,
		y,
		vx: dir.vx * speed,
		vy: dir.vy * speed,
		energy,
		trail: [],
		alive: true
	};
}

function makeAtom(isotope: string, x: number, y: number): Atom {
	const dir = randomDir();

	return {
		id: uid(),
		x,
		y,
		vx: dir.vx * 0.05,
		vy: dir.vy * 0.05,
		isotope,
		radius: ATOM_RADIUS,
		pulseT: 0,
		lifetime:
			ISOTOPES[isotope].type === 'product'
				? 600 + Math.random() * 400
				: Infinity
	};
}

// ─────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────
function initAtoms() {
	atoms = [];
	const cx = config.canvasW / 2;
	const cy = config.canvasH / 2;

	for (let i = 0; i < config.fuelCount; i++) {
		const angle = (i / config.fuelCount) * Math.PI * 2;
		const r = 120 + rand(-40, 40);

		const iso =
			config.fuel === 'MOX'
				? i % 2 === 0
					? 'U235'
					: 'Pu239'
				: config.fuel;

		atoms.push(makeAtom(iso, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
	}

	for (let i = 0; i < config.absorberCount; i++) {
		const angle = Math.random() * Math.PI * 2;
		const r = 120 + rand(-50, 50); // same region as fuel

		atoms.push(
			makeAtom(
				config.absorber,
				cx + Math.cos(angle) * r,
				cy + Math.sin(angle) * r
			)
		);
	}
}

// ─────────────────────────────────────────────────────────────
// TICK (FULL FIXED VERSION)
// ─────────────────────────────────────────────────────────────
function tick() {
	const { canvasW, canvasH, temperature } = config;

	let produced = 0;
	let consumed = 0;

	const atomsToRemove = new Set<number>();
	const newNeutrons: Neutron[] = [];

	// ── Atom update
	for (const atom of atoms) {
		if (atom.pulseT > 0) atom.pulseT -= 0.05;

		// lifetime decay
		if (atom.lifetime !== Infinity) {
			atom.lifetime--;
			if (atom.lifetime <= 0) {
				atomsToRemove.add(atom.id);
				continue;
			}
		}

		const k = 0.2 + temperature * 0.25;
		atom.x += atom.vx * k;
		atom.y += atom.vy * k;
	}

	// ── Neutrons
	for (const n of neutrons) {
		if (!n.alive) continue;

		n.trail.unshift({ x: n.x, y: n.y });
		if (n.trail.length > TRAIL_MAX) n.trail.length = TRAIL_MAX;

		n.x += n.vx * 0.85;
		n.y += n.vy * 0.85;

		// thermalization
		if (n.energy === 'fast' && Math.random() < 0.02 + temperature * 0.01) {
			n.energy = 'thermal';
		}

		const rSum2 = (ATOM_RADIUS + 6) ** 2;

		for (const atom of atoms) {
			if (atomsToRemove.has(atom.id)) continue;
			if (dist2(n, atom) > rSum2) continue;

			const iso = ISOTOPES[atom.isotope];

			const isFuel = iso.type === 'fuel';
			const isAbs = iso.type === 'absorber';
			const isProd = iso.type === 'product';

			const fissionProb =
				isFuel && iso.fissile
					? n.energy === 'thermal'
						? 0.9
						: 0.25
					: 0;

			const absorbProb = isAbs ? 0.85 : isProd ? 0.05 : 0.12;

			const r = Math.random();

			if (r < fissionProb) {
				n.alive = false;
				consumed++;
				atomsToRemove.add(atom.id);

				const yieldN = 2 + (Math.random() < 0.5 ? 1 : 0);

				for (let i = 0; i < yieldN; i++) {
					newNeutrons.push(makeNeutron(atom.x, atom.y));
					produced++;
				}

				// controlled product spawning
				const currentProducts = atoms.filter(a => ISOTOPES[a.isotope].type === 'product').length;

				if (currentProducts < PRODUCT_MAX && Math.random() < 0.5) {
					atoms.push(makeAtom('Ba141', atom.x + rand(-6, 6), atom.y + rand(-6, 6)));
					atoms.push(makeAtom('Kr92', atom.x + rand(-6, 6), atom.y + rand(-6, 6)));
				}

			} else if (r < fissionProb + absorbProb) {
				n.alive = false;
				consumed++;

			} else {
				const dir = randomDir();
				const speed = n.energy === 'fast' ? NEUTRON_FAST_SPEED : NEUTRON_THERMAL_SPEED;
				n.vx = dir.vx * speed;
				n.vy = dir.vy * speed;
			}

			break;
		}
	}

	// cleanup
	neutrons = neutrons.filter(n => n.alive);
	neutrons.push(...newNeutrons);
	atoms = atoms.filter(a => !atomsToRemove.has(a.id));

	// keff
	windowProduced += produced;
	windowConsumed += consumed;
	windowTick++;

	if (windowTick > 20) {
		if (windowConsumed > 0) {
			keff = keff * 0.85 + (windowProduced / windowConsumed) * 0.15;
		}
		windowProduced = 0;
		windowConsumed = 0;
		windowTick = 0;
	}
	function buildLegend() {
	const seen = new Set<string>();

	for (const a of atoms) {
		seen.add(a.isotope);
	}

	return Array.from(seen).map((iso) => ({
		isotope: iso,
		color: ISOTOPES[iso].color,
		label: ISOTOPES[iso].name
	}));
}
	// output
	self.postMessage({
		type: 'tick',
		neutrons,
		atoms,
		keff,
		legend: buildLegend(),
		neutronCount: neutrons.length
	});
}

// ─────────────────────────────────────────────────────────────
// Messaging
// ─────────────────────────────────────────────────────────────
self.onmessage = ({ data }) => {
	const { type, payload } = data;

	if (type === 'init') {
		Object.assign(config, payload);
		initAtoms();
	}

	if (type === 'config') {
		Object.assign(config, payload);
		initAtoms();
		neutrons = [];
	}

	if (type === 'scan') {
		const cx = config.canvasW / 2;
		const cy = config.canvasH / 2;

		const dx = cx - 20;
		const dy = cy - config.canvasH / 2;

		const mag = Math.hypot(dx, dy);

		// normalized base direction
		let vx = dx / mag;
		let vy = dy / mag;

		// small angular noise (radians)
		const jitter = (Math.random() - 0.5) * 0.2; // ~±0.1 rad (~±6°)

		const cos = Math.cos(jitter);
		const sin = Math.sin(jitter);

		// rotate vector
		const rx = vx * cos - vy * sin;
		const ry = vx * sin + vy * cos;

		neutrons.push(
			makeNeutron(20, config.canvasH / 2, 'fast', {
				vx: rx,
				vy: ry
			})
		);
	}

	if (type === 'start') {
		if (!running) {
			running = true;
			tickId = setInterval(tick, 16);
		}
	}

	if (type === 'pause') {
		running = false;
		clearInterval(tickId);
	}

	if (type === 'reset') {
		running = false;
		clearInterval(tickId);
		neutrons = [];
		initAtoms();
	}
};