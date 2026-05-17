import type { PwrState, ChartSeries } from '../../physics/pwrTypes.js';

const BG = '#070a0e';
const GRID_DOT = 'rgba(255,255,255,0.018)';
const VESSEL_STROKE = '#5a6578';
const VESSEL_FILL = 'rgba(8,14,22,0.9)';
const FLUX_CYAN = '#00cfff';
const HOT_RED = '#e8221a';
const WARN_YELLOW = '#f5c518';
const COOL_BLUE = '#60a5fa';
const FUEL_BASE = '#e8943a';
const ROD_COLOR = '#222833';
const COOLANT_PARTICLE = '#88b8d8';

const CHART_PAD = 5;

// ─── Core grid constants ─────────────────────────────────────────────────
const GRID = 17;
const ROD_RINGS: { bank: string; ringIdx: number; positions: number[] }[] = [
	{ bank: 'shutdown', ringIdx: 6, positions: [0, 4, 8, 12] },
	{ bank: 'shutdown', ringIdx: 7, positions: [2, 6, 10, 14] },
	{ bank: 'control', ringIdx: 4, positions: [1, 5, 9, 13] },
	{ bank: 'control', ringIdx: 5, positions: [3, 7, 11, 15] },
	{ bank: 'regulating', ringIdx: 2, positions: [0, 4, 8, 12] },
	{ bank: 'regulating', ringIdx: 3, positions: [2, 6, 10, 14] }
];

// Pre-compute which grid cells have control rods
const rodCellMap: Map<string, string> = new Map();
for (const ring of ROD_RINGS) {
	for (const pos of ring.positions) {
		const angle = (pos / 16) * Math.PI * 2 - Math.PI / 2;
		const col = Math.round(GRID / 2 + ring.ringIdx * Math.cos(angle));
		const row = Math.round(GRID / 2 + ring.ringIdx * Math.sin(angle));
		rodCellMap.set(`${row},${col}`, ring.bank);
	}
}

// ─── Helpers ────────────────────────────────────────────────────────────
function clamp(v: number, lo: number, hi: number): number {
	return v < lo ? lo : v > hi ? hi : v;
}

function rgrad(
	ctx: CanvasRenderingContext2D,
	cx: number, cy: number, r: number,
	stops: { o: number; c: string }[]
) {
	const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
	for (const s of stops) g.addColorStop(s.o, s.c);
	return g;
}

function heatColor(normT: number): string {
	// normT: 0 = cool (560K), 1 = hot (2800K)
	const t = clamp(normT, 0, 1);
	const r = Math.round(40 + t * 215);
	const g = Math.round(160 * (1 - t * 0.8));
	const b = Math.round(200 * (1 - t));
	return `rgb(${r},${g},${b})`;
}

// ─── Canvas clearing ─────────────────────────────────────────────────────
export function clearCanvas(ctx: CanvasRenderingContext2D, w: number, h: number) {
	ctx.fillStyle = BG;
	ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = GRID_DOT;
	const sp = 28;
	for (let x = sp; x < w; x += sp)
		for (let y = sp; y < h; y += sp) {
			ctx.beginPath();
			ctx.arc(x, y, 0.6, 0, Math.PI * 2);
			ctx.fill();
		}
}

// ─── Core vessel ─────────────────────────────────────────────────────────
export function drawCoreVessel(ctx: CanvasRenderingContext2D, w: number, h: number) {
	const cx = w / 2;
	const cy = h / 2;
	const r = Math.min(w, h) * 0.44;
	// Glow
	ctx.beginPath();
	ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(80,100,140,0.08)';
	ctx.fill();
	// Vessel body
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = VESSEL_FILL;
	ctx.fill();
	// Stroke
	ctx.strokeStyle = VESSEL_STROKE;
	ctx.lineWidth = 2;
	ctx.stroke();
	// Inner baffle
	ctx.beginPath();
	ctx.arc(cx, cy, r * 0.93, 0, Math.PI * 2);
	ctx.strokeStyle = 'rgba(100,120,160,0.2)';
	ctx.lineWidth = 0.8;
	ctx.stroke();

	return { cx, cy, r };
}

// ─── Fuel assembly cell grid ─────────────────────────────────────────────
export function drawFuelAssemblyGrid(
	ctx: CanvasRenderingContext2D,
	state: PwrState,
	cx: number, cy: number, vesselR: number
) {
	const coreR = vesselR * 0.9;
	const cellSz = (coreR * 2) / GRID;
	const ox = cx - coreR;
	const oy = cy - coreR;

	const normFuelTemp = clamp((state.fuelTempK - 560) / (2800 - 560), 0, 1);
	const normBurnup = clamp(state.burnupMWdPerKg / 50, 0, 1);

	for (let row = 0; row < GRID; row++) {
		for (let col = 0; col < GRID; col++) {
			const ax = ox + col * cellSz + cellSz / 2;
			const ay = oy + row * cellSz + cellSz / 2;
			const dist = Math.sqrt((ax - cx) ** 2 + (ay - cy) ** 2);
			if (dist > coreR - cellSz * 0.2) continue;

			const key = `${row},${col}`;
			const rodBank = rodCellMap.get(key);

			let fill: string;
			let label: string;
			let labelColor: string;
			const sz = cellSz - 1.5;

			if (rodBank) {
				// Control rod position — show as dark control rod cell
				const rodPos = state.rodPositions[rodBank as 'shutdown' | 'control' | 'regulating'];
				if (rodPos > 0.3) {
					fill = ROD_COLOR;
					label = 'C';
					labelColor = rodBank === 'shutdown' ? HOT_RED : rodBank === 'control' ? WARN_YELLOW : FLUX_CYAN;
				} else {
					fill = heatColor(normFuelTemp * (1 + normBurnup * 0.3));
					label = 'F';
					labelColor = 'rgba(255,255,255,0.7)';
				}
			} else {
				// Regular fuel assembly — heat map coloring
				fill = heatColor(normFuelTemp * (1 + normBurnup * 0.3));
				label = 'F';
				labelColor = 'rgba(255,255,255,0.55)';
			}

			// Draw cell
			const sx = ax - sz / 2;
			const sy = ay - sz / 2;
			ctx.fillStyle = fill;
			ctx.fillRect(sx, sy, sz, sz);

			// Cell border
			ctx.strokeStyle = 'rgba(0,0,0,0.35)';
			ctx.lineWidth = 0.4;
			ctx.strokeRect(sx, sy, sz, sz);

			// Label
			if (sz > 10) {
				ctx.fillStyle = labelColor;
				ctx.font = `${Math.round(sz * 0.45)}px "JetBrains Mono", monospace`;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText(label, ax, ay + 0.5);
			}
		}
	}
}

// ─── Flux glow ───────────────────────────────────────────────────────────
export function drawFluxGlow(
	ctx: CanvasRenderingContext2D,
	state: PwrState,
	cx: number, cy: number, vesselR: number,
	t: number
) {
	const intensity = state.fluxIntensity;
	if (intensity < 0.01) return;
	const pulse = 1 + Math.sin(t * 1.4) * 0.035;
	const alpha = clamp(intensity * pulse, 0, 0.35);
	const r = vesselR * 0.86 * (0.6 + intensity * 0.4);

	const g = rgrad(ctx, cx, cy, r, [
		{ o: 0, c: `rgba(0,207,255,${alpha})` },
		{ o: 0.55, c: `rgba(0,180,255,${alpha * 0.35})` },
		{ o: 1, c: 'rgba(0,100,255,0)' }
	]);

	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fillStyle = g;
	ctx.fill();
}

// ─── Coolant flow particles ──────────────────────────────────────────────
export function drawCoolantFlow(
	ctx: CanvasRenderingContext2D,
	cx: number, cy: number, vesselR: number,
	t: number
) {
	const flowR = vesselR + 14;
	const count = 28;
	const speed = 0.25;

	for (let i = 0; i < count; i++) {
		const base = (i / count) * Math.PI * 2;
		const angle = (base + t * speed * Math.PI * 2) % (Math.PI * 2);
		const px = cx + Math.cos(angle) * flowR;
		const py = cy + Math.sin(angle) * flowR;
		ctx.beginPath();
		ctx.arc(px, py, 1.1, 0, Math.PI * 2);
		ctx.fillStyle = COOLANT_PARTICLE;
		ctx.globalAlpha = 0.35 + (i % 4) * 0.15;
		ctx.fill();
	}
	ctx.globalAlpha = 1;
}

// ─── Electric output meter ──────────────────────────────────────────────
export function drawElectricMeter(
	ctx: CanvasRenderingContext2D,
	state: PwrState,
	w: number, h: number,
	cx: number, cy: number, vesselR: number
) {
	// Positioned on the right side of the core view
	const thermalMW = state.n * 3400; // rated thermal MW
	const elecMW = thermalMW * 0.33; // ~33% thermal efficiency
	const ratedElecMW = 1120; // ~3400 * 0.33

	const meterX = w - 42;
	const meterY = cy - vesselR + 10;
	const meterW = 18;
	const meterH = vesselR * 2 - 20;
	const fillH = clamp(elecMW / ratedElecMW, 0, 1) * meterH;

	// Meter background
	ctx.fillStyle = 'rgba(0,0,0,0.6)';
	ctx.strokeStyle = 'rgba(255,255,255,0.12)';
	ctx.lineWidth = 0.8;
	ctx.fillRect(meterX, meterY, meterW, meterH);
	ctx.strokeRect(meterX, meterY, meterW, meterH);

	// Fill (gradient from bottom → top)
	const g = ctx.createLinearGradient(meterX, meterY + meterH, meterX, meterY);
	g.addColorStop(0, '#4ade80');
	g.addColorStop(0.5, '#f5c518');
	g.addColorStop(1, HOT_RED);
	ctx.fillStyle = g;
	ctx.fillRect(meterX + 1, meterY + meterH - fillH, meterW - 2, fillH);

	// Label
	ctx.save();
	ctx.translate(meterX - 6, meterY + meterH / 2);
	ctx.rotate(-Math.PI / 2);
	ctx.fillStyle = 'rgba(255,255,255,0.45)';
	ctx.font = '8px "JetBrains Mono", monospace';
	ctx.textAlign = 'center';
	ctx.fillText('MWe', 0, 0);
	ctx.restore();

	// Value at top
	ctx.fillStyle = 'rgba(255,255,255,0.75)';
	ctx.font = '9px "JetBrains Mono", monospace';
	ctx.textAlign = 'center';
	const valLabel = elecMW >= 100 ? elecMW.toFixed(0) : elecMW.toFixed(1);
	ctx.fillText(valLabel, meterX + meterW / 2, meterY - 6);

	// Max at bottom
	ctx.fillStyle = 'rgba(255,255,255,0.3)';
	ctx.font = '7px "JetBrains Mono", monospace';
	ctx.fillText(ratedElecMW.toFixed(0), meterX + meterW / 2, meterY + meterH + 11);
}

// ─── Status text overlay ─────────────────────────────────────────────────
export function drawStatusOverlay(
	ctx: CanvasRenderingContext2D,
	state: PwrState,
	w: number, h: number,
	cx: number
) {
	const x = cx;
	const y = h - 18;
	ctx.textAlign = 'center';
	ctx.font = '11px "JetBrains Mono", monospace';

	if (state.isScrammed) {
		ctx.fillStyle = HOT_RED;
		ctx.fillText(`■ SCRAMMED — ${state.tripReason ?? 'Manual'}`, x, y);
	} else if (state.isTripped) {
		ctx.fillStyle = WARN_YELLOW;
		ctx.fillText(`▲ TRIPPED — ${state.tripReason ?? 'Unknown'}`, x, y);
	} else {
		ctx.fillStyle = 'rgba(154,150,144,0.55)';
		const pct = (state.n * 100).toFixed(1);
		ctx.fillText(`PWR Operating — ${pct}% Power  |  k-eff: ${state.kEff.toFixed(4)}`, x, y);
	}

	// Core stats HUD top-right
	ctx.textAlign = 'right';
	ctx.font = '9px "JetBrains Mono", monospace';
	const stats = [
		`ρ: ${state.reactivity.toFixed(0)} pcm`,
		`T_f: ${state.fuelTempK.toFixed(0)} K`,
		`T_c: ${state.coolantTempK.toFixed(0)} K`,
		`Xe: ${(state.xenon135 * 1e6).toFixed(2)}`
	];
	let sy = 20;
	for (const s of stats) {
		ctx.fillStyle = 'rgba(154,150,144,0.5)';
		ctx.fillText(s, w - 14, sy);
		sy += 13;
	}
}

// ─── Strip Chart Series ──────────────────────────────────────────────────
export function createChartSeries(label: string, color: string, min: number, max: number, size = 300): ChartSeries {
	return { label, color, data: new Float64Array(size), cursor: 0, min, max };
}

export function pushChartSample(series: ChartSeries, value: number) {
	series.data[series.cursor] = value;
	series.cursor = (series.cursor + 1) % series.data.length;
}

// ─── Strip Chart Canvas ──────────────────────────────────────────────────
export function drawStripCharts(
	ctx: CanvasRenderingContext2D,
	charts: ChartSeries[],
	w: number, h: number
) {
	const n = charts.length;
	if (n === 0) return;
	const cols = 3;
	const rows = Math.ceil(n / cols);
	const cw = (w - CHART_PAD * (cols + 1)) / cols;
	const ch = (h - CHART_PAD * (rows + 1)) / rows;

	for (let i = 0; i < n; i++) {
		const col = i % cols;
		const row = Math.floor(i / cols);
		const cx = CHART_PAD + col * (cw + CHART_PAD);
		const cy = CHART_PAD + row * (ch + CHART_PAD);
		drawSingleChart(ctx, charts[i], cx, cy, cw, ch);
	}
}

function drawSingleChart(
	ctx: CanvasRenderingContext2D,
	s: ChartSeries,
	x: number, y: number, w: number, h: number
) {
	const p = 3; // internal padding
	// BG
	ctx.fillStyle = 'rgba(0,0,0,0.45)';
	ctx.fillRect(x, y, w, h);
	ctx.strokeStyle = 'rgba(255,255,255,0.06)';
	ctx.lineWidth = 0.5;
	ctx.strokeRect(x, y, w, h);

	// Grid lines
	ctx.strokeStyle = 'rgba(255,255,255,0.04)';
	ctx.lineWidth = 0.3;
	for (let g = 0; g <= 2; g++) {
		const gy = y + (h / 2) * g;
		ctx.beginPath();
		ctx.moveTo(x, gy);
		ctx.lineTo(x + w, gy);
		ctx.stroke();
	}

	// Label
	ctx.fillStyle = 'rgba(154,150,144,0.55)';
	ctx.font = '7px "JetBrains Mono", monospace';
	ctx.textAlign = 'left';
	ctx.fillText(s.label, x + p, y + 9);

	// Current value
	const lastIdx = (s.cursor - 1 + s.data.length) % s.data.length;
	const lastVal = s.data[lastIdx];
	let valText: string;
	if (s.label.includes('Temp')) valText = lastVal.toFixed(0) + ' K';
	else if (s.label.includes('k-eff')) valText = lastVal.toFixed(4);
	else if (s.label.includes('Xe')) valText = lastVal.toFixed(1) + '%';
	else if (s.label.includes('React')) valText = lastVal.toFixed(0);
	else valText = lastVal.toFixed(1);

	ctx.textAlign = 'right';
	ctx.fillStyle = s.color;
	ctx.fillText(valText, x + w - p, y + 9);

	// Trace
	if (s.data.every(v => v === 0)) return;

	const range = s.max - s.min;
	ctx.strokeStyle = s.color;
	ctx.lineWidth = 0.9;
	ctx.beginPath();

	let started = false;
	for (let i = 0; i < s.data.length; i++) {
		const idx = (s.cursor + i) % s.data.length;
		const v = s.data[idx];
		// Skip leading zeros
		if (!started && v === 0) continue;
		started = true;

		const sx = x + (i / s.data.length) * w;
		const sy = y + h - p - ((v - s.min) / range) * (h - p * 2);
		if (i === 0 || (idx === s.cursor && started)) ctx.moveTo(sx, sy);
		else ctx.lineTo(sx, sy);
	}
	ctx.stroke();

	// k-eff reference line at 1.0
	if (s.label.includes('k-eff')) {
		const ry = y + h - p - ((1.0 - s.min) / range) * (h - p * 2);
		ctx.strokeStyle = 'rgba(255,255,255,0.12)';
		ctx.setLineDash([2, 4]);
		ctx.beginPath();
		ctx.moveTo(x, ry);
		ctx.lineTo(x + w, ry);
		ctx.stroke();
		ctx.setLineDash([]);
	}
}

// ─── Core HUD readout text (for top-left) ─────────────────────────────────
export function drawCoreHUD(
	ctx: CanvasRenderingContext2D,
	state: PwrState,
	cx: number, cy: number, vesselR: number
) {
	const x = cx - vesselR + 8;
	const y = cy - vesselR + 16;
	ctx.textAlign = 'left';
	ctx.font = '10px "JetBrains Mono", monospace';
	ctx.fillStyle = 'rgba(255,255,255,0.6)';
	ctx.fillText(`Power: ${(state.n * 100).toFixed(1)}%`, x, y);
	ctx.fillText(`Period: ${!isFinite(state.reactorPeriod) ? '∞' : state.reactorPeriod > 999 ? '∞' : state.reactorPeriod.toFixed(1) + 's'}`, x, y + 14);
	ctx.fillText(`Boron: ${state.boronPPM.toFixed(0)} ppm`, x, y + 28);
}

// Re-export for external use
export { rodCellMap };
