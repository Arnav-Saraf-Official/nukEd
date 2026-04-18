<script lang="ts">
	import { onMount } from 'svelte';
	import UIOverlay from './UIOverlay.svelte';
	import Legend from './Legend.svelte';
	import { clearCanvas, drawAtom, drawNeutron, drawTrail } from './renderer.ts';
	import SimWorker from '$lib/physics/engine.worker.ts?worker';

	// ─── Reactive State ───────────────────────────────────────────────────────
	let canvasEl: HTMLCanvasElement;

	let keff = $state(0.0);
	let neutronCount = $state(0);
	let legend = $state<{ isotope: string; color: string; label: string }[]>([]);
	let running = $state(false);

	let config = $state({
		fuel: 'U235',
		absorber: 'B11',
		fuelCount: 25,
		absorberCount: 10,
		temperature: 1.0,
		canvasW: 900,
		canvasH: 600
	});

	// Latest snapshot from worker — plain object, not reactive (updated each tick)
	let snapshot = { neutrons: [] as any[], atoms: [] as any[], keff: 0, legend: [] as any[] };

	// ─── Computed ─────────────────────────────────────────────────────────────
	let criticalState = $derived(
		keff >= 1.5
			? 'supercritical'
			: keff >= 1.0
				? 'critical'
				: keff >= 0.9
					? 'approaching'
					: 'subcritical'
	);

	// ─── Worker Bridge ────────────────────────────────────────────────────────
	let worker: Worker;
	let rafId: number;

	onMount(() => {
		const canvas = canvasEl;
		const ctx = canvas.getContext('2d')!;

		// ── Resize handler ──────────────────────────────────────────────────────
		const sizeCanvas = () => {
			const rect = canvas.parentElement!.getBoundingClientRect();
			canvas.width = rect.width;
			canvas.height = rect.height;
			const dims = { canvasW: rect.width, canvasH: rect.height };
			Object.assign(config, dims);
			worker?.postMessage({ type: 'config', payload: dims });
		};

		// ── Start worker ────────────────────────────────────────────────────────
		worker = new SimWorker();

		worker.onmessage = ({ data }) => {
			if (data.type === 'tick') {
				snapshot = data;
				keff = data.keff;
				neutronCount = data.neutronCount ?? data.neutrons.length;
				legend = data.legend;
			}
			// reset_ack: snapshot already cleared by the reset tick in worker
		};

		sizeCanvas();
		worker.postMessage({ type: 'init', payload: { ...config } });

		const ro = new ResizeObserver(sizeCanvas);
		ro.observe(canvas.parentElement!);

		// ── RAF render loop ──────────────────────────────────────────────────────
		const render = () => {
			clearCanvas(ctx);

			// Trails first (under atoms)
			for (const n of snapshot.neutrons) drawTrail(ctx, n);
			// Atoms
			for (const a of snapshot.atoms) drawAtom(ctx, a);
			// Neutron dots on top
			for (const n of snapshot.neutrons) drawNeutron(ctx, n);

			rafId = requestAnimationFrame(render);
		};
		render();

		return () => {
			cancelAnimationFrame(rafId);
			worker?.terminate();
			ro.disconnect();
		};
	});

	// ─── Control Handlers ─────────────────────────────────────────────────────
	function handleConfigChange(partial: Partial<typeof config>) {
		const next = { ...config, ...partial };
		config = next;

		worker?.postMessage({
			type: 'config',
			payload: partial // ONLY send what changed
		});
	}

	function handleScan() {
		if (!running) running = true;
		worker?.postMessage({ type: 'scan' });
	}

	function handleToggleRun() {
		running = !running;
		worker?.postMessage({ type: running ? 'start' : 'pause' });
	}

	function handleReset() {
		running = false;
		keff = 0;
		snapshot = { neutrons: [], atoms: [], keff: 0, legend: [] };
		worker?.postMessage({ type: 'reset' });
	}
</script>

<div class="sim-wrap">
	<canvas bind:this={canvasEl} class="sim-canvas" aria-label="Nuclear reaction simulation canvas"
	></canvas>

	<UIOverlay
		{config}
		{keff}
		{criticalState}
		{running}
		{neutronCount}
		onConfigChange={handleConfigChange}
		onScan={handleScan}
		onToggleRun={handleToggleRun}
		onReset={handleReset}
	/>

	<Legend {legend} />

	<!-- Criticality Banner -->
	{#if criticalState !== 'subcritical'}
		<div
			class="crit-banner"
			class:approaching={criticalState === 'approaching'}
			class:critical={criticalState === 'critical'}
			class:supercritical={criticalState === 'supercritical'}
			aria-live="assertive"
		>
			{#if criticalState === 'approaching'}
				◈ APPROACHING CRITICAL &nbsp;— k-eff = {keff.toFixed(3)}
			{:else if criticalState === 'critical'}
				⚠ CRITICAL — SELF-SUSTAINING — k-eff = {keff.toFixed(3)}
			{:else}
				⚡ SUPER CRITICAL — RUNAWAY — k-eff = {keff.toFixed(3)}
			{/if}
		</div>
	{/if}

	<!-- Neutron count HUD -->
	<div class="hud-neutrons" aria-label="Active neutrons">
		<span class="hud-label">NEUTRONS</span>
		<span class="hud-value">{neutronCount}</span>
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
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	/* ── Criticality Banner ─────────────────────────────────────────────────── */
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
		background: rgba(245, 197, 24, 0.12);
		border: 1px solid rgba(245, 197, 24, 0.45);
		color: #f5c518;
		box-shadow: 0 0 18px rgba(245, 197, 24, 0.18);
	}
	.critical {
		background: rgba(232, 34, 26, 0.14);
		border: 1px solid rgba(232, 34, 26, 0.55);
		color: #ff4422;
		box-shadow: 0 0 28px rgba(232, 34, 26, 0.28);
	}
	.supercritical {
		background: rgba(255, 107, 43, 0.18);
		border: 1px solid rgba(255, 107, 43, 0.75);
		color: #ff6b2b;
		box-shadow: 0 0 40px rgba(255, 107, 43, 0.45);
	}

	@keyframes bannerPulse {
		0%,
		100% {
			opacity: 0.82;
		}
		50% {
			opacity: 1;
		}
	}

	/* ── Neutron HUD ────────────────────────────────────────────────────────── */
	.hud-neutrons {
		position: absolute;
		bottom: 1.2rem;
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
		font-size: 0.55rem;
		letter-spacing: 0.2em;
		color: rgba(154, 150, 144, 0.55);
	}
	.hud-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 1.4rem;
		color: rgba(0, 207, 255, 0.7);
		line-height: 1;
	}
</style>
