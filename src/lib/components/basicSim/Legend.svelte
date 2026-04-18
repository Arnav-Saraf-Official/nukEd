<script lang="ts">
	import { flip } from 'svelte/animate';
	import { crossfade } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';

	type LegendItem = { isotope: string; color: string; label: string };
	let { legend }: { legend: LegendItem[] } = $props();

	const [send, receive] = crossfade({
		duration: 500,
		easing: quintOut,
		fallback(node, params) {
			const style = getComputedStyle(node);
			const transform = style.transform === 'none' ? '' : style.transform;

			return {
				duration: 500,
				easing: quintOut,
				css: (t) => `
          transform: ${transform} scale(${t});
          opacity: ${t}
        `
			};
		}
	});
</script>

<div class="legend-panel" aria-label="Atom and Neutron Legend">
	<div class="legend-header">LEGEND</div>

	<div class="legend-group">
		<div class="group-label">Neutrons</div>
		<div class="legend-row">
			<div class="swatch neutron fast"></div>
			<span class="label">Fast</span>
		</div>
		<div class="legend-row">
			<div class="swatch neutron thermal"></div>
			<span class="label">Thermal (Heat)</span>
		</div>
	</div>

	<div class="legend-group">
		<div class="group-label">Atoms</div>
		<div class="atom-list">
			{#each legend as item (item.isotope)}
				<div
					class="legend-row"
					in:receive={{ key: item.isotope }}
					out:send={{ key: item.isotope }}
					animate:flip={{ duration: 400 }}
				>
					<div
						class="swatch atom"
						style="background: {item.color}; box-shadow: 0 0 8px {item.color}aa;"
					></div>
					<span class="label">{item.label}</span>
				</div>
			{/each}
		</div>
	</div>
</div>

<style>
	.legend-panel {
		position: absolute;
		top: 1rem;
		right: 1rem;
		width: 170px;
		background: rgba(6, 7, 10, 0.7);
		backdrop-filter: blur(12px);
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 3px;
		padding: 0.8rem 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
		z-index: 10;
		pointer-events: none; /* Let clicks pass through to canvas if needed, though mostly it's just viz */
	}

	.legend-header {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.6rem;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: rgba(154, 150, 144, 0.7);
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
		padding-bottom: 0.4rem;
	}

	.legend-group {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.group-label {
		font-size: 0.6rem;
		color: rgba(240, 237, 232, 0.4);
		text-transform: uppercase;
		letter-spacing: 0.1em;
		margin-bottom: 0.1rem;
	}

	.atom-list {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.legend-row {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.swatch {
		border-radius: 50%;
		flex-shrink: 0;
	}

	.swatch.neutron {
		width: 6px;
		height: 6px;
		margin: 0 2px;
	}
	.swatch.neutron.fast {
		background: #00cfff;
		box-shadow: 0 0 6px rgba(0, 207, 255, 0.8);
	}
	.swatch.neutron.thermal {
		background: #ff3a1a;
		box-shadow: 0 0 6px rgba(255, 58, 26, 0.8);
	}

	.swatch.atom {
		width: 10px;
		height: 10px;
		border: 1px solid rgba(255, 255, 255, 0.3);
	}

	.label {
		font-size: 0.72rem;
		color: rgba(240, 237, 232, 0.85);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
