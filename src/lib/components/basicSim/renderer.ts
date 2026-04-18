/**
 * Canvas 2D renderer for the BasicSim nuclear reaction simulator.
 * All draw calls run on the main thread — receives serialized snapshots from the worker.
 */

// ─── Color Maps ───────────────────────────────────────────────────────────────
export const ATOM_COLORS: Record<string, string> = {
	U235: '#ff8c00',
	U238: '#8b6914',
	Pu239: '#a855f7',
	Ba141: '#22d3ee',
	Kr92: '#4ade80',
	B11: '#f43f5e',
	Mn55: '#f97316',
	Pb: '#94a3b8'
};

export const NEUTRON_COLORS: Record<string, string> = {
	fast: '#00cfff', // blue — fast energy
	thermal: '#ff3a1a' // red  — heat/thermal energy
};

export const NEUTRON_GLOW: Record<string, string> = {
	fast: 'rgba(0, 207, 255, 0.7)',
	thermal: 'rgba(255, 58, 26, 0.7)'
};

// ─── Color Helpers ────────────────────────────────────────────────────────────
function parseHex(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function rgbaStr(hex: string, alpha: number): string {
	const [r, g, b] = parseHex(hex);
	return `rgba(${r},${g},${b},${alpha})`;
}

function mixColor(hex: string, targetHex: string, t: number): string {
	const [r1, g1, b1] = parseHex(hex);
	const [r2, g2, b2] = parseHex(targetHex);
	const r = Math.round(r1 + (r2 - r1) * t);
	const g = Math.round(g1 + (g2 - g1) * t);
	const b = Math.round(b1 + (b2 - b1) * t);
	return `rgb(${r},${g},${b})`;
}

// ─── Background ───────────────────────────────────────────────────────────────
export function clearCanvas(ctx: CanvasRenderingContext2D) {
	const { width: w, height: h } = ctx.canvas;

	// Deep void background
	ctx.fillStyle = '#06070a';
	ctx.fillRect(0, 0, w, h);

	// Subtle dot grid
	ctx.save();
	ctx.fillStyle = 'rgba(255,255,255,0.025)';
	const spacing = 28;
	for (let x = spacing / 2; x < w; x += spacing) {
		for (let y = spacing / 2; y < h; y += spacing) {
			ctx.beginPath();
			ctx.arc(x, y, 0.8, 0, Math.PI * 2);
			ctx.fill();
		}
	}
	ctx.restore();
}

// ─── Atoms ────────────────────────────────────────────────────────────────────
export function drawAtom(ctx: CanvasRenderingContext2D, atom: any) {
	const color = ATOM_COLORS[atom.isotope] ?? '#aaaaaa';
	const r = atom.radius;
	const { x, y, pulseT } = atom;

	ctx.save();

	// Fission pulse halo
	if (pulseT > 0) {
		const haloR = r * (1 + pulseT * 1.4);
		ctx.beginPath();
		ctx.arc(x, y, haloR, 0, Math.PI * 2);
		const grad = ctx.createRadialGradient(x, y, r * 0.5, x, y, haloR);
		grad.addColorStop(0, rgbaStr(color, pulseT * 0.5));
		grad.addColorStop(1, rgbaStr(color, 0));
		ctx.fillStyle = grad;
		ctx.fill();
	}

	// Atom body — radial gradient for 3D feel
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	const bodyGrad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
	bodyGrad.addColorStop(0, mixColor(color, '#ffffff', 0.32));
	bodyGrad.addColorStop(0.6, color);
	bodyGrad.addColorStop(1, mixColor(color, '#000000', 0.55));
	ctx.fillStyle = bodyGrad;
	ctx.shadowColor = color;
	ctx.shadowBlur = 10 + pulseT * 20;
	ctx.fill();

	// Rim
	ctx.beginPath();
	ctx.arc(x, y, r, 0, Math.PI * 2);
	ctx.strokeStyle = rgbaStr(color, 0.55 + pulseT * 0.4);
	ctx.lineWidth = 1.2;
	ctx.shadowBlur = 0;
	ctx.stroke();

	ctx.restore();
}

// ─── Neutron Trails ───────────────────────────────────────────────────────────
export function drawTrail(ctx: CanvasRenderingContext2D, neutron: any) {
	const trail = neutron.trail;
	if (trail.length < 2) return;

	const color = NEUTRON_COLORS[neutron.energy];
	const len = trail.length;

	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	// Draw segments from newest to oldest, fading out
	// Start from current neutron pos
	const pts = [{ x: neutron.x, y: neutron.y }, ...trail];

	for (let i = 0; i < pts.length - 1 && i < len; i++) {
		const t0 = 1 - i / len;
		const alpha = t0 * t0 * 0.85; // quadratic fade
		const width = Math.max(0.4, (1 - i / len) * 2.8);

		ctx.beginPath();
		ctx.moveTo(pts[i].x, pts[i].y);
		ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
		ctx.strokeStyle = rgbaStr(color, alpha);
		ctx.lineWidth = width;
		ctx.shadowColor = NEUTRON_GLOW[neutron.energy];
		ctx.shadowBlur = 5 * t0;
		ctx.stroke();
	}

	ctx.restore();
}

// ─── Neutron Dot ─────────────────────────────────────────────────────────────
export function drawNeutron(ctx: CanvasRenderingContext2D, neutron: any) {
	const color = NEUTRON_COLORS[neutron.energy];

	ctx.save();
	ctx.beginPath();
	ctx.arc(neutron.x, neutron.y, 3.2, 0, Math.PI * 2);

	const g = ctx.createRadialGradient(neutron.x - 1, neutron.y - 1, 0.3, neutron.x, neutron.y, 3.2);
	g.addColorStop(0, '#ffffff');
	g.addColorStop(0.4, color);
	g.addColorStop(1, rgbaStr(color, 0.6));
	ctx.fillStyle = g;
	ctx.shadowColor = NEUTRON_GLOW[neutron.energy];
	ctx.shadowBlur = 14;
	ctx.fill();
	ctx.restore();
}

