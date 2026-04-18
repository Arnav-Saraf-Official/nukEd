<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { ParticleField } from '$lib/scenes/ParticleField.js';
	import { ShockwaveRipple } from '$lib/scenes/ShockwaveRipple.js';
	import { ChainReaction } from '$lib/scenes/ChainReaction.js';
	import { ProbabilityCloud } from '$lib/scenes/ProbabilityCloud.js';

	interface Scene {
		init(): void;
		start(): void;
		stop(): void;
		destroy(): void;
		onResize(): void;
	}

	type Slot = 'A' | 'B';

	// Mapping class names or keys to the actual classes
	const ALL_SCENES = {
		ParticleField,
		ChainReaction,
		ShockwaveRipple,
		ProbabilityCloud
	};

	type SceneKey = keyof typeof ALL_SCENES;

	let {
		cycleDuration = 22000,
		fadeDuration = 2000,
		// Pass an array of keys to enable, e.g., ['ParticleField', 'ShockwaveRipple']
		enabledScenes = Object.keys(ALL_SCENES) as SceneKey[]
	} = $props<{
		cycleDuration?: number;
		fadeDuration?: number;
		enabledScenes?: SceneKey[];
	}>();

	// Filter the classes based on the prop
	let activeSceneClasses = $derived(enabledScenes.map((key) => ALL_SCENES[key]).filter(Boolean));

	let canvasA: HTMLCanvasElement, canvasB: HTMLCanvasElement;
	let activeCanvas = $state<Slot>('A');
	let opacity = $state<Record<Slot, number>>({ A: 1, B: 0 });

	let sceneIndex = $state(0);
	let instances = $state<Record<Slot, Scene | null>>({ A: null, B: null });
	let cycleTimer: any = null;
	let resizeObserver: ResizeObserver | null = null;

	function getCanvas(slot: Slot) {
		return slot === 'A' ? canvasA : canvasB;
	}

	function launchScene(slot: Slot, SceneClass: new (canvas: HTMLCanvasElement) => Scene) {
		const canvas = getCanvas(slot);
		if (!canvas || !SceneClass) return;
		if (instances[slot]) instances[slot].destroy();

		const inst = new SceneClass(canvas);
		inst.init();
		inst.start();
		instances[slot] = inst;
	}

	function crossfade() {
		// If only one scene or zero scenes are enabled, don't swap
		if (activeSceneClasses.length <= 1) return;

		const incoming: Slot = activeCanvas === 'A' ? 'B' : 'A';
		const outgoing: Slot = activeCanvas;

		sceneIndex = (sceneIndex + 1) % activeSceneClasses.length;
		launchScene(incoming, activeSceneClasses[sceneIndex]);

		const start = performance.now();

		function step(now: number) {
			const t = Math.min((now - start) / fadeDuration, 1);
			opacity[incoming] = t;
			opacity[outgoing] = 1 - t;

			if (t < 1) {
				requestAnimationFrame(step);
			} else {
				activeCanvas = incoming;
				if (instances[outgoing]) {
					instances[outgoing].destroy();
					instances[outgoing] = null;
				}
			}
		}
		requestAnimationFrame(step);
	}

	onMount(() => {
		if (activeSceneClasses.length > 0) {
			launchScene('A', activeSceneClasses[0]);
			cycleTimer = setInterval(crossfade, cycleDuration);
		}

		resizeObserver = new ResizeObserver(() => {
			for (const slot of ['A', 'B'] as Slot[]) {
				instances[slot]?.onResize();
			}
		});

		if (canvasA?.parentElement) {
			resizeObserver.observe(canvasA.parentElement);
		}
	});

	onDestroy(() => {
		clearInterval(cycleTimer);
		resizeObserver?.disconnect();
		for (const slot of ['A', 'B'] as Slot[]) {
			instances[slot]?.destroy();
		}
	});
</script>

<div class="scene-root" aria-hidden="true">
	<canvas bind:this={canvasA} class="scene-canvas" style="opacity: {opacity.A};"></canvas>
	<canvas bind:this={canvasB} class="scene-canvas" style="opacity: {opacity.B};"></canvas>
</div>

<style>
	.scene-root {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: transparent;
	}

	.scene-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		will-change: opacity;
		pointer-events: none;
	}
</style>
