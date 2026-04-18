<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';

	// ── GLOBAL SCALE ──
	const SCALE = 0.5;

	// ── State ──
	let x = $state(-200);
	let y = $state(-200);
	let isHovering = $state(false);
	let exploding = $state(false);
	let visible = $state(false);

	type Particle = {
		id: number;
		angle: number;
		dist: number;
		size: number;
		hue: number;
	};

	let particles = $state<Particle[]>([]);

	const ORBITS = [
		{ tilt: 0, baseDur: 2.6, hoverDur: 0.55, radius: 26, color: '#00d4ff' },
		{ tilt: 60, baseDur: 2.0, hoverDur: 0.42, radius: 26, color: '#4de3ff' },
		{ tilt: 120, baseDur: 1.5, hoverDur: 0.32, radius: 26, color: '#80f0ff' }
	];

	const PARTICLE_COUNT = 24;

	function triggerExplosion() {
		if (exploding) return;

		particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
			id: i,
			angle: (360 / PARTICLE_COUNT) * i + Math.random() * 12,
			dist: 40 + Math.random() * 60,
			size: 2 + Math.random() * 3.5,
			hue: Math.random() < 0.15 ? 200 : Math.random() * 50
		}));

		exploding = true;
		setTimeout(() => {
			exploding = false;
			particles = [];
		}, 700);
	}

	function isClickable(el: HTMLElement | null): boolean {
		if (!el) return false;

		const tag = el.tagName.toLowerCase();
		if (['a', 'button', 'input', 'select', 'textarea', 'label'].includes(tag)) return true;

		const role = el.getAttribute('role') ?? '';
		if (['button', 'link', 'menuitem', 'tab'].includes(role)) return true;

		// 🔥 SSR guard
		if (!browser) return false;

		try {
			return window.getComputedStyle(el).cursor === 'pointer';
		} catch {
			return false;
		}
	}

	function handleMouseMove(e: MouseEvent) {
		x = e.clientX;
		y = e.clientY;
		visible = true;
	}

	function handleMouseOver(e: MouseEvent) {
		const target = e.target as HTMLElement | null;
		isHovering = isClickable(target);
	}

	function handleMouseUp() {
		triggerExplosion();
	}

	function handleMouseLeave() {
		visible = false;
	}

	onMount(() => {
		// 🔥 safe: only runs in browser
		document.documentElement.style.cursor = 'none';

		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseover', handleMouseOver);
		document.addEventListener('mouseup', handleMouseUp);
		document.addEventListener('mouseleave', handleMouseLeave);
	});

	onDestroy(() => {
		if (!browser) return;

		document.documentElement.style.cursor = '';

		document.removeEventListener('mousemove', handleMouseMove);
		document.removeEventListener('mouseover', handleMouseOver);
		document.removeEventListener('mouseup', handleMouseUp);
		document.removeEventListener('mouseleave', handleMouseLeave);
	});
</script>

{#if visible}
	<div
		class="atom-cursor"
		class:hovering={isHovering}
		class:exploding
		style="
			left:{x}px;
			top:{y}px;
			--scale:{SCALE};
		"
	>
		<!-- SVG Core -->
		<svg viewBox="-70 -70 140 140" class="atom-svg">
			<circle cx="0" cy="0" r="45" class="glow-rest" />
			<circle cx="0" cy="0" r="60" class="glow-hover" />

			{#each ORBITS as o}
				<ellipse
					cx="0"
					cy="0"
					rx={o.radius - 0.4}
					ry={(o.radius - 0.4) * 0.35}
					class="orbit-ring"
					transform="rotate({o.tilt})"
				/>
			{/each}

			<circle cx="0" cy="0" r="6" class="nucleus-dot" />
		</svg>

		<!-- Electrons -->
		{#each ORBITS as o}
			<div
				class="orbit-arm"
				style="
					--tilt:{o.tilt}deg;
					--dur:{isHovering ? o.hoverDur : o.baseDur}s;
					--radius:{o.radius}px;
					--electron-color:{o.color};
				"
			>
				<div class="electron"></div>
			</div>
		{/each}

		<!-- Explosion -->
		{#if exploding}
			{#each particles as p (p.id)}
				<div
					class="spark"
					style="
						--angle:{p.angle}deg;
						--dist:{p.dist}px;
						width:{p.size}px;
						height:{p.size}px;
						background:hsl({p.hue},100%,65%);
					"
				></div>
			{/each}
		{/if}
	</div>
{/if}

<style>
	.atom-cursor {
		position: fixed;
		transform: translate(-50%, -50%) scale(var(--scale));
		width: 180px;
		height: 180px;
		pointer-events: none;
		z-index: 9999;
	}

	.atom-svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.glow-rest {
		fill: rgba(255, 80, 20, 0.25);
		filter: blur(12px);
		transition: opacity 0.3s;
	}

	.glow-hover {
		fill: rgba(255, 140, 40, 0.6);
		filter: blur(13px);
		opacity: 0;
		transition: opacity 0.3s;
		border-radius: 100rem;
	}

	.hovering .glow-rest {
		opacity: 0;
	}
	.hovering .glow-hover {
		opacity: 0.3;
	}

	.nucleus-dot {
		fill: #ff5a1f;
		filter: drop-shadow(0 0 8px rgba(255, 90, 30, 0.7));
	}

	.orbit-ring {
		fill: none;
		stroke: rgba(255, 120, 30, 0.25);
		stroke-width: 0.7;
	}

	.orbit-arm {
		position: absolute;
		top: 50%;
		left: 50%;
		animation: spin var(--dur) linear infinite;
		animation-delay: calc(var(--tilt) * -0.01s);
	}

	@keyframes spin {
		from {
			transform: translate(-50%, -50%) rotateZ(var(--tilt)) rotateX(65deg) rotateZ(0deg);
		}
		to {
			transform: translate(-50%, -50%) rotateZ(var(--tilt)) rotateX(65deg) rotateZ(360deg);
		}
	}

	.electron {
		position: absolute;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		top: calc(1 * var(--radius));
		left: -6px;
		background: var(--electron-color);
		box-shadow: 0 0 8px var(--electron-color);
	}

	.spark {
		position: absolute;
		top: 50%;
		left: 50%;
		border-radius: 50%;
		animation: explode 0.6s ease-out forwards;
	}

	@keyframes explode {
		from {
			transform: translate(-50%, -50%) rotate(var(--angle)) translateX(0);
			opacity: 1;
		}
		to {
			transform: translate(-50%, -50%) rotate(var(--angle)) translateX(var(--dist));
			opacity: 0;
		}
	}
</style>