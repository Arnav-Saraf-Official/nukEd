<script lang="ts">
	import { onMount } from 'svelte';
	import type { PwrState, ChartSeries, MainToWorkerMessage, WorkerToMainMessage } from '$lib/physics/pwrTypes';
	import PwrOverlay from './PwrOverlay.svelte';
	import PwrLegend from './PwrLegend.svelte';
	import {
		clearCanvas,
		drawCoreVessel,
		drawFuelAssemblyGrid,
		drawFluxGlow,
		drawCoolantFlow,
		drawElectricMeter,
		drawStatusOverlay,
		drawCoreHUD,
		createChartSeries,
		pushChartSample,
		drawStripCharts
	} from './PwrRenderer.ts';
	import PwrWorker from '$lib/physics/pwr-engine.worker.ts?worker';

	// ─── Reactive State ────────────────────────────────────────────────────
	let coreCanvas: HTMLCanvasElement;
	let chartCanvas: HTMLCanvasElement;
	let running = $state(false);
	let timeScale = $state(1);
	let autoScramEnabled = $state(true);

	let state = $state<PwrState>(defaultState());

	let chartSeries = $state<ChartSeries[]>([
		createChartSeries('Power %', '#ff6b2b', 0, 150),
		createChartSeries('k-eff', '#00cfff', 0.9, 1.1),
		createChartSeries('T Fuel', '#e8221a', 500, 3000),
		createChartSeries('T Cool', '#4ade80', 500, 650),
		createChartSeries('React pcm', '#f5c518', -5000, 2000),
		createChartSeries('Xe %Eq', '#a78bfa', 0, 200)
	]);

	function defaultState(): PwrState {
		return {
			time: 0,
			n: 1,
			kEff: 1.0,
			reactivity: 0,
			reactivityBreakdown: { rods: 0, boron: 0, doppler: 0, moderator: 0, xenon: 0, samarium: 0, total: 0 },
			reactorPeriod: Infinity,
			precursorConcentrations: [0, 0, 0, 0, 0, 0],
			fuelTempK: 950,
			coolantTempK: 580,
			coolantPressurePa: 15.5e6,
			voidFraction: 0,
			iodine135: 0,
			xenon135: 0,
			promethium149: 0,
			samarium149: 0,
			boronPPM: 1000,
			rodPositions: { shutdown: 0, control: 0.08, regulating: 0.15 },
			isScrammed: false,
			isTripped: false,
			tripReason: null,
			burnupMWdPerKg: 0,
			fluxIntensity: 1
		};
	}

	// ─── Worker Bridge ────────────────────────────────────────────────────
	let worker: Worker;
	let rafId: number;
	let latestState: PwrState = defaultState();

	onMount(() => {
		const coreCtx = coreCanvas.getContext('2d')!;
		const chartCtx = chartCanvas.getContext('2d')!;

		const sizeCanvases = () => {
			const rect = coreCanvas.parentElement!.getBoundingClientRect();
			const totalH = rect.height;
			const coreH = totalH * 0.72;
			const chartH = totalH * 0.28;

			coreCanvas.width = rect.width;
			coreCanvas.height = coreH;
			chartCanvas.style.top = coreH + 'px';
			chartCanvas.width = rect.width;
			chartCanvas.height = chartH;
		};

		worker = new PwrWorker();

		worker.onmessage = ({ data }: MessageEvent<WorkerToMainMessage>) => {
			if (data.type === 'tick') {
				latestState = data.payload;
				state = data.payload;

				pushChartSample(chartSeries[0], data.payload.n * 100);
				pushChartSample(chartSeries[1], data.payload.kEff);
				pushChartSample(chartSeries[2], data.payload.fuelTempK);
				pushChartSample(chartSeries[3], data.payload.coolantTempK);
				pushChartSample(chartSeries[4], data.payload.reactivity);
				pushChartSample(chartSeries[5], data.payload.xenon135 > 0 ? Math.min(200, data.payload.xenon135 * 1e6) : 0);
			}
		};

		sizeCanvases();
		worker.postMessage({
			type: 'init',
			payload: {
				fuel: 'UO2_3.5%',
				initialPowerPercent: 100,
				rodBanks: [
					{ id: 'shutdown', label: 'Shutdown', totalWorthPCM: -8000, maxInsertSpeed: 3.0, position: 0 },
					{ id: 'control', label: 'Control', totalWorthPCM: -3000, maxInsertSpeed: 0.5, position: 0.08 },
					{ id: 'regulating', label: 'Regulating', totalWorthPCM: -800, maxInsertSpeed: 0.8, position: 0.15 }
				],
				trips: {
					highFlux: { enabled: true, setpointPercent: 120 },
					highFuelTemp: { enabled: true, setpointK: 2800 },
					highCoolantTemp: { enabled: true, setpointK: 620 },
					lowCoolantPressure: { enabled: true, setpointPa: 13e6 }
				},
				initialBoronPPM: 1000,
				physicsHz: 20,
				timeScale: 1
			}
		} satisfies MainToWorkerMessage);

		const ro = new ResizeObserver(sizeCanvases);
		ro.observe(coreCanvas.parentElement!);

		const render = (timestampMs: number) => {
			const t = timestampMs / 1000;
			const s = latestState;

			clearCanvas(coreCtx, coreCanvas.width, coreCanvas.height);
			const { cx, cy, r } = drawCoreVessel(coreCtx, coreCanvas.width, coreCanvas.height);
			drawFuelAssemblyGrid(coreCtx, s, cx, cy, r);
			drawFluxGlow(coreCtx, s, cx, cy, r, t);
			drawCoolantFlow(coreCtx, cx, cy, r, t);
			drawElectricMeter(coreCtx, s, coreCanvas.width, coreCanvas.height, cx, cy, r);
			drawCoreHUD(coreCtx, s, cx, cy, r);
			drawStatusOverlay(coreCtx, s, coreCanvas.width, coreCanvas.height, cx);

			drawStripCharts(chartCtx, chartSeries, chartCanvas.width, chartCanvas.height);

			rafId = requestAnimationFrame(render);
		};
		render(0);

		return () => {
			cancelAnimationFrame(rafId);
			worker?.terminate();
			ro.disconnect();
		};
	});

	// ─── Control Handlers ─────────────────────────────────────────────────
	function handleSetRod(bank: string, position: number) {
		// Optimistic update: reflect immediately in UI
		const key = bank as 'shutdown' | 'control' | 'regulating';
		state.rodPositions[key] = position;
		latestState.rodPositions[key] = position;
		worker?.postMessage({ type: 'setRods', payload: { bank: bank as never, position } });
	}

	function handleSetBoron(ppm: number) {
		// Optimistic update
		state.boronPPM = ppm;
		latestState.boronPPM = ppm;
		worker?.postMessage({ type: 'setBoron', payload: { ppm } });
	}

	function handleScram() {
		worker?.postMessage({ type: 'scram' });
	}

	function handleResetTrip() {
		worker?.postMessage({ type: 'resetTrip' });
	}

	function handleToggleAutoScram() {
		autoScramEnabled = !autoScramEnabled;
		worker?.postMessage({ type: 'toggleAutoScram' });
	}

	function handleToggleRun() {
		running = !running;
		worker?.postMessage({ type: running ? 'start' : 'pause' });
	}

	function handleReset() {
		running = false;
		state = defaultState();
		latestState = defaultState();
		worker?.postMessage({ type: 'reset' });
	}

	function handleSetTimeScale(factor: number) {
		timeScale = factor;
		worker?.postMessage({ type: 'setTimeScale', payload: { factor } });
	}

	function handleConfigChange(partial: Record<string, unknown>) {
		worker?.postMessage({ type: 'config', payload: partial });
	}
</script>

{#snippet criticalityBanner()}
	{#if state.kEff >= 1.05}
		<div class="crit-banner supercritical" aria-live="assertive">
			⚡ SUPERCRITICAL — k-eff = {state.kEff.toFixed(4)}
		</div>
	{:else if state.kEff >= 1.0}
		<div class="crit-banner critical" aria-live="assertive">
			⚠ CRITICAL — k-eff = {state.kEff.toFixed(4)}
		</div>
	{:else if state.kEff >= 0.95}
		<div class="crit-banner approaching" aria-live="assertive">
			◈ APPROACHING CRITICAL — k-eff = {state.kEff.toFixed(4)}
		</div>
	{/if}
{/snippet}

{#snippet tripBanner()}
	{#if state.isScrammed}
		<div class="trip-banner scrammed" aria-live="assertive">
			■ SCRAMMED — {state.tripReason ?? 'Manual SCRAM'}
		</div>
	{:else if state.isTripped}
		<div class="trip-banner tripped" aria-live="assertive">
			▲ TRIPPED — {state.tripReason ?? 'Unknown'}
		</div>
	{/if}
{/snippet}

{#snippet UIStuff()}
	{@const legendItems = [
		{ color: '#e8943a', label: 'Fuel Assembly (F)' },
		{ color: '#222833', label: 'Control Rod (C)' },
		{ color: '#00cfff', label: 'Cherenkov Flux' },
		{ color: '#4ade80', label: 'Electric Output' }
	]}

	<PwrOverlay
		pwrState={state}
		{running}
		{timeScale}
		onSetRod={handleSetRod}
		onSetBoron={handleSetBoron}
		onScram={handleScram}
		onResetTrip={handleResetTrip}
		onToggleRun={handleToggleRun}
		onReset={handleReset}
		onSetTimeScale={handleSetTimeScale}
		onConfigChange={handleConfigChange}
		onToggleAutoScram={handleToggleAutoScram}
		{autoScramEnabled}
	/>

	<PwrLegend items={legendItems} />
{/snippet}

<div class="sim-wrap">
	<canvas
		bind:this={coreCanvas}
		class="sim-canvas core-canvas"
		aria-label="PWR reactor core visualization"
	></canvas>

	<canvas
		bind:this={chartCanvas}
		class="sim-canvas chart-canvas"
		aria-label="Reactor parameter strip charts"
	></canvas>

	{@render UIStuff()}

	{@render criticalityBanner()}
	{@render tripBanner()}

	<div class="hud-power" aria-label="Reactor power">
		<span class="hud-label">POWER</span>
		<span class="hud-value">{(state.n * 100).toFixed(1)}%</span>
	</div>
</div>

<style>
	.sim-wrap {
		position: relative;
		width: 100%;
		height: 100%;
		background: #06070a;
		overflow: hidden;
	}

	.sim-canvas {
		position: absolute;
		left: 0;
		width: 100%;
		display: block;
	}

	.core-canvas {
		top: 0;
		height: 72%;
	}

	.chart-canvas {
		height: 28%;
	}

	/* Criticality Banner */
	.crit-banner {
		position: absolute;
		top: 1rem;
		left: 50%;
		transform: translateX(-50%);
		padding: 0.45rem 1.6rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.68rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		border-radius: 2px;
		z-index: 30;
		pointer-events: none;
		white-space: nowrap;
		animation: bannerPulse 1.6s ease-in-out infinite;
	}
	.approaching {
		background: rgba(245,197,24,0.12);
		border: 1px solid rgba(245,197,24,0.45);
		color: #f5c518;
		box-shadow: 0 0 18px rgba(245,197,24,0.18);
	}
	.critical {
		background: rgba(74,222,128,0.12);
		border: 1px solid rgba(74,222,128,0.45);
		color: #4ade80;
		box-shadow: 0 0 18px rgba(74,222,128,0.18);
	}
	.supercritical {
		background: rgba(255,107,43,0.18);
		border: 1px solid rgba(255,107,43,0.75);
		color: #ff6b2b;
		box-shadow: 0 0 40px rgba(255,107,43,0.45);
	}

	/* Trip Banner */
	.trip-banner {
		position: absolute;
		top: 3.5rem;
		left: 50%;
		transform: translateX(-50%);
		padding: 0.4rem 1.4rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.65rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		border-radius: 2px;
		z-index: 30;
		pointer-events: none;
		white-space: nowrap;
		animation: bannerPulse 0.8s ease-in-out infinite;
	}
	.scrammed {
		background: rgba(232,34,26,0.18);
		border: 1px solid rgba(232,34,26,0.7);
		color: #e8221a;
		box-shadow: 0 0 40px rgba(232,34,26,0.5);
	}
	.tripped {
		background: rgba(245,197,24,0.14);
		border: 1px solid rgba(245,197,24,0.55);
		color: #f5c518;
		box-shadow: 0 0 24px rgba(245,197,24,0.3);
	}

	@keyframes bannerPulse {
		0%,100% { opacity: 0.82; }
		50% { opacity: 1; }
	}

	/* Power HUD */
	.hud-power {
		position: absolute;
		bottom: 30%;
		right: 1.2rem;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.1rem;
		z-index: 20;
		pointer-events: none;
	}
	.hud-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.52rem;
		letter-spacing: 0.2em;
		color: rgba(154,150,144,0.55);
	}
	.hud-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 1.3rem;
		color: rgba(255,107,43,0.75);
		line-height: 1;
	}
</style>
