<script lang="ts">
	type Props = {
		config: {
			fuel: string;
			absorber: string;
			fuelCount: number;
			absorberCount: number;
			temperature: number;
		};
		keff: number;
		criticalState: string;
		running: boolean;
		neutronCount: number;
		onConfigChange: (p: Record<string, unknown>) => void;
		onScan: () => void;
		onToggleRun: () => void;
		onReset: () => void;
	};

	let {
		config,
		keff,
		criticalState,
		running,
		neutronCount,
		onConfigChange,
		onScan,
		onToggleRun,
		onReset
	}: Props = $props();

	// Local mirrors so sliders feel instant
	/* svelte-ignore state_referenced_locally */
	let fuel = $state(config.fuel);
	/* svelte-ignore state_referenced_locally */
	let absorber = $state(config.absorber);
	/* svelte-ignore state_referenced_locally */
	let fuelCount = $state(config.fuelCount);
	/* svelte-ignore state_referenced_locally */
	let absorberCount = $state(config.absorberCount);
	/* svelte-ignore state_referenced_locally */
	let temperature = $state(config.temperature);

	// Sync if parent resets
	$effect(() => {
		fuel = config.fuel;
		absorber = config.absorber;
		fuelCount = config.fuelCount;
		absorberCount = config.absorberCount;
		temperature = config.temperature;
	});

	function emit() {
		onConfigChange({ fuel, absorber, fuelCount, absorberCount, temperature });
	}

	// Derived temperature label
	let tempLabel = $derived(
		temperature < 0.6
			? 'Sub-cooled'
			: temperature < 1.2
				? 'Nominal'
				: temperature < 2.0
					? 'Elevated'
					: 'Overheat'
	);

	// k-eff bar fill (0–2 range capped)
	let keffPercent = $derived(Math.min((keff / 2.0) * 100, 100));
	let keffBarColor = $derived(
		keff >= 1.5 ? '#ff6b2b' : keff >= 1.0 ? '#ff3a1a' : keff >= 0.9 ? '#f5c518' : '#00cfff'
	);
</script>

<div class="overlay" aria-label="Simulator controls">
	<div class="panel">
		<!-- ── Header ─────────────────────────────────────────────────────────── -->
		<div class="panel-head">
			<span class="panel-title">REACTOR CONTROLS</span>
			<div class="status-dot" class:active={running} title={running ? 'Running' : 'Paused'}></div>
		</div>

		<!-- ── k-eff Display ─────────────────────────────────────────────────── -->
		<div
			class="keff-block"
			class:crit-glow={criticalState === 'critical' || criticalState === 'supercritical'}
		>
			<div class="keff-row">
				<span class="keff-label">k-effective</span>
				<span class="keff-value" style="color:{keffBarColor}">{keff.toFixed(3)}</span>
			</div>
			<div class="keff-bar-track">
				<div
					class="keff-bar-fill"
					style="width:{keffPercent}%; background:{keffBarColor}; box-shadow: 0 0 8px {keffBarColor}55;"
				></div>
				<div class="keff-bar-critical-line" title="k=1.0 (critical)"></div>
			</div>
			<div class="keff-sublabels">
				<span style="color:rgba(154,150,144,0.5)">0</span>
				<span style="color:{keffBarColor};font-size:0.58rem">{criticalState.toUpperCase()}</span>
				<span style="color:rgba(154,150,144,0.5)">2</span>
			</div>
		</div>

		<div class="divider"></div>

		<!-- ── Fuel Section ───────────────────────────────────────────────────── -->
		<div class="section-label">Fuel</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="fuel-select">Isotope</label>
			<select id="fuel-select" class="ctrl-select" bind:value={fuel} onchange={emit}>
				<option value="U235">U-235 (highly fissile)</option>
				<option value="U238">U-238 (fertile)</option>
				<option value="Pu239">Pu-239 (highly fissile)</option>
				<option value="MOX">MOX (U235 + Pu239 blend)</option>
			</select>
		</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="fuel-count">
				Fuel atoms
				<span class="badge">{fuelCount}</span>
			</label>
			<input
				id="fuel-count"
				class="ctrl-slider"
				type="range"
				min="5"
				max="250"
				step="1"
				bind:value={fuelCount}
				oninput={emit}
			/>
		</div>

		<div class="divider"></div>

		<!-- ── Absorber Section ───────────────────────────────────────────────── -->
		<div class="section-label">Absorber / Control</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="abs-select">Material</label>
			<select id="abs-select" class="ctrl-select" bind:value={absorber} onchange={emit}>
				<option value="None">None</option>
				<option value="B11">Boron-11 (σ ≈ 767 b)</option>
				<option value="C12">Carbon-12 (σ ≈ 3.5 b)</option>
				<option value="Mn55">Mn-55 (σ ≈ 13 b)</option>
				<option value="Pb">Lead (σ ≈ 0.17 b)</option>
			</select>
		</div>

		{#if absorber !== 'None'}
			<div class="ctrl-group">
				<label class="ctrl-label" for="abs-count">
					Absorber atoms
					<span class="badge">{absorberCount}</span>
				</label>
				<input
					id="abs-count"
					class="ctrl-slider absorber"
					type="range"
					min="0"
					max="40"
					step="1"
					bind:value={absorberCount}
					oninput={emit}
				/>
			</div>
		{/if}

		<div class="divider"></div>

		<!-- ── Temperature ───────────────────────────────────────────────────── -->
		<div class="section-label">Moderator Temperature</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="temp-slider">
				Temperature
				<span class="badge temp-badge">{temperature.toFixed(1)} T — {tempLabel}</span>
			</label>
			<input
				id="temp-slider"
				class="ctrl-slider temp"
				type="range"
				min="0.1"
				max="3.0"
				step="0.1"
				bind:value={temperature}
				oninput={emit}
			/>
			<div class="temp-axis">
				<span>Cool</span>
				<span>Nominal</span>
				<span>Hot</span>
			</div>
		</div>

		<div class="divider"></div>

		<!-- ── Buttons ──────────────────────────────────────────────────────── -->
		<div class="btn-row">
			<button
				class="btn scan"
				id="btn-scan"
				onclick={onScan}
				title="Fire a single neutron into the core"
			>
				⚡ Scan
			</button>
			<button
				class="btn run"
				id="btn-run"
				class:is-running={running}
				onclick={onToggleRun}
				title={running ? 'Pause simulation' : 'Start simulation'}
			>
				{running ? '⏸ Pause' : '▶ Run'}
			</button>
		</div>

		<button
			class="btn reset"
			id="btn-reset"
			onclick={onReset}
			title="Reset simulation to initial state"
		>
			↺ Reset Simulation
		</button>
	</div>
</div>

<style>
	/* ── Layout ─────────────────────────────────────────────────────────────── */
	.overlay {
		position: absolute;
		top: 0;
		left: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		padding: 1rem;
		z-index: 10;
		pointer-events: none;
	}

	.panel {
		pointer-events: all;
		width: 238px;
		background: rgba(6, 7, 10, 0.88);
		backdrop-filter: blur(20px) saturate(1.4);
		border: 1px solid rgba(255, 107, 43, 0.18);
		border-radius: 3px;
		padding: 1rem 1rem 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		box-shadow:
			0 8px 48px rgba(0, 0, 0, 0.7),
			inset 0 0 0 1px rgba(255, 255, 255, 0.03);
		max-height: calc(100vh - 2rem);
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: thin;
		scrollbar-color: #2a2a2a transparent;
	}

	/* ── Panel Header ──────────────────────────────────────────────────────── */
	.panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.panel-title {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.6rem;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--orange, #ff6b2b);
	}

	.status-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #2a2a2a;
		border: 1px solid #444;
		transition:
			background 0.3s,
			box-shadow 0.3s;
	}
	.status-dot.active {
		background: #4ade80;
		box-shadow: 0 0 8px rgba(74, 222, 128, 0.6);
		animation: dotBlink 1.4s ease-in-out infinite;
	}
	@keyframes dotBlink {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.5;
		}
	}

	/* ── k-eff Block ───────────────────────────────────────────────────────── */
	.keff-block {
		background: rgba(255, 255, 255, 0.025);
		border: 1px solid rgba(255, 255, 255, 0.06);
		border-radius: 2px;
		padding: 0.65rem 0.75rem 0.55rem;
		transition: box-shadow 0.4s;
	}
	.keff-block.crit-glow {
		box-shadow: 0 0 20px rgba(232, 34, 26, 0.2);
		border-color: rgba(232, 34, 26, 0.3);
	}

	.keff-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 0.45rem;
	}
	.keff-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.6rem;
		letter-spacing: 0.15em;
		color: rgba(154, 150, 144, 0.7);
		text-transform: uppercase;
	}
	.keff-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 1.35rem;
		font-weight: 400;
		letter-spacing: 0.04em;
		transition: color 0.4s;
		line-height: 1;
	}

	.keff-bar-track {
		position: relative;
		height: 4px;
		background: rgba(255, 255, 255, 0.07);
		border-radius: 2px;
		overflow: visible;
		margin-bottom: 0.3rem;
	}
	.keff-bar-fill {
		height: 100%;
		border-radius: 2px;
		transition:
			width 0.3s ease,
			background 0.4s;
	}
	/* Critical line at 50% (k=1.0) */
	.keff-bar-critical-line {
		position: absolute;
		top: -3px;
		left: 50%;
		transform: translateX(-50%);
		width: 1px;
		height: 10px;
		background: rgba(255, 255, 255, 0.35);
	}
	.keff-sublabels {
		display: flex;
		justify-content: space-between;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.56rem;
		letter-spacing: 0.1em;
	}

	/* ── Divider ───────────────────────────────────────────────────────────── */
	.divider {
		height: 1px;
		background: rgba(255, 255, 255, 0.05);
		margin: 0 -0.25rem;
	}

	/* ── Section Label ─────────────────────────────────────────────────────── */
	.section-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.57rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: rgba(154, 150, 144, 0.55);
		margin-bottom: -0.25rem;
	}

	/* ── Control Groups ────────────────────────────────────────────────────── */
	.ctrl-group {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.ctrl-label {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.75rem;
		color: rgba(240, 237, 232, 0.72);
		letter-spacing: 0.02em;
		cursor: default;
	}

	.badge {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.62rem;
		color: var(--orange, #ff6b2b);
		background: rgba(255, 107, 43, 0.1);
		padding: 0.1rem 0.4rem;
		border-radius: 2px;
		border: 1px solid rgba(255, 107, 43, 0.2);
	}

	.temp-badge {
		font-size: 0.58rem;
		max-width: 120px;
		text-align: right;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* ── Select ────────────────────────────────────────────────────────────── */
	.ctrl-select {
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid rgba(255, 255, 255, 0.1);
		color: #f0ede8;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.68rem;
		padding: 0.35rem 0.5rem;
		border-radius: 2px;
		cursor: pointer;
		outline: none;
		transition: border-color 0.2s;
		width: 100%;
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='rgba(255,107,43,0.6)'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 0.6rem center;
		padding-right: 1.6rem;
	}
	.ctrl-select:focus,
	.ctrl-select:hover {
		border-color: rgba(255, 107, 43, 0.4);
		background-color: rgba(255, 255, 255, 0.06);
	}
	.ctrl-select option {
		background: #111;
		color: #f0ede8;
	}

	/* ── Sliders ───────────────────────────────────────────────────────────── */
	.ctrl-slider {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 4px;
		border-radius: 2px;
		background: rgba(255, 255, 255, 0.08);
		outline: none;
		cursor: pointer;
	}
	.ctrl-slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--orange, #ff6b2b);
		box-shadow: 0 0 8px rgba(255, 107, 43, 0.6);
		cursor: pointer;
		transition: transform 0.15s;
	}
	.ctrl-slider::-webkit-slider-thumb:hover {
		transform: scale(1.25);
	}
	.ctrl-slider::-moz-range-thumb {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--orange, #ff6b2b);
		box-shadow: 0 0 8px rgba(255, 107, 43, 0.6);
		border: none;
		cursor: pointer;
	}

	/* Absorber slider: rose accent */
	.ctrl-slider.absorber::-webkit-slider-thumb {
		background: #f43f5e;
		box-shadow: 0 0 8px rgba(244, 63, 94, 0.6);
	}
	.ctrl-slider.absorber::-moz-range-thumb {
		background: #f43f5e;
	}

	/* Temperature slider: cherenkov blue accent */
	.ctrl-slider.temp::-webkit-slider-thumb {
		background: #00cfff;
		box-shadow: 0 0 8px rgba(0, 207, 255, 0.6);
	}
	.ctrl-slider.temp::-moz-range-thumb {
		background: #00cfff;
	}

	.temp-axis {
		display: flex;
		justify-content: space-between;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.54rem;
		color: rgba(154, 150, 144, 0.45);
		letter-spacing: 0.08em;
		margin-top: 0.1rem;
	}

	/* ── Buttons ───────────────────────────────────────────────────────────── */
	.btn-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		padding: 0.5rem 0.6rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.68rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		border: 1px solid transparent;
		border-radius: 2px;
		cursor: pointer;
		transition:
			background 0.18s,
			box-shadow 0.18s,
			transform 0.1s;
	}
	.btn:active {
		transform: scale(0.97);
	}

	.scan {
		background: rgba(245, 197, 24, 0.12);
		border-color: rgba(245, 197, 24, 0.4);
		color: #f5c518;
	}
	.scan:hover {
		background: rgba(245, 197, 24, 0.2);
		box-shadow: 0 0 16px rgba(245, 197, 24, 0.25);
	}

	.run {
		background: rgba(74, 222, 128, 0.1);
		border-color: rgba(74, 222, 128, 0.35);
		color: #4ade80;
	}
	.run:hover {
		background: rgba(74, 222, 128, 0.18);
		box-shadow: 0 0 16px rgba(74, 222, 128, 0.22);
	}
	.run.is-running {
		background: rgba(255, 107, 43, 0.1);
		border-color: rgba(255, 107, 43, 0.35);
		color: #ff6b2b;
	}
	.run.is-running:hover {
		box-shadow: 0 0 16px rgba(255, 107, 43, 0.22);
	}

	.reset {
		width: 100%;
		background: transparent;
		border-color: rgba(255, 255, 255, 0.08);
		color: rgba(154, 150, 144, 0.6);
		font-size: 0.62rem;
	}
	.reset:hover {
		border-color: rgba(255, 255, 255, 0.18);
		color: rgba(240, 237, 232, 0.8);
		background: rgba(255, 255, 255, 0.04);
	}
</style>
