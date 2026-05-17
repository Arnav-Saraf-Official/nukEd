<script lang="ts">
	type LegendItem = { color: string; label: string };

	let { items }: { items: LegendItem[] } = $props();
</script>

<div class="legend-wrap">
	<div class="legend-panel">
		<div class="legend-title">LEGEND</div>
		<div class="divider"></div>
		{#each items as item (item.label)}
			<div class="legend-row">
				<span class="legend-swatch" style="background:{item.color};box-shadow:0 0 6px {item.color}66;"></span>
				<span class="legend-label">{item.label}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	.legend-wrap {
		position: absolute;
		top: 0;
		right: 0;
		padding: 1rem;
		z-index: 10;
		pointer-events: none;
	}

	.legend-panel {
		background: rgba(6,7,10,0.75);
		backdrop-filter: blur(12px);
		border: 1px solid rgba(255,255,255,0.06);
		border-radius: 3px;
		padding: 0.6rem 0.8rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.legend-title {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.52rem;
		letter-spacing: 0.2em;
		color: rgba(154,150,144,0.5);
		text-transform: uppercase;
		text-align: center;
	}

	.divider {
		height: 1px;
		background: rgba(255,255,255,0.05);
	}

	.legend-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.legend-swatch {
		width: 8px; height: 8px;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.legend-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.54rem;
		color: rgba(240,237,232,0.65);
		letter-spacing: 0.04em;
		white-space: nowrap;
	}
</style>
