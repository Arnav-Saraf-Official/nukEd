<script lang="ts">
	import type { PwrState } from '$lib/physics/pwrTypes';

	type Props = {
		pwrState: PwrState;
		running: boolean;
		timeScale: number;
		onSetRod: (bank: string, position: number) => void;
		onSetBoron: (ppm: number) => void;
		onScram: () => void;
		onResetTrip: () => void;
		onToggleRun: () => void;
		onReset: () => void;
		onSetTimeScale: (factor: number) => void;
		onConfigChange: (p: Record<string, unknown>) => void;
		onToggleAutoScram: () => void;
		autoScramEnabled: boolean;
	};

	let {
		pwrState,
		running,
		timeScale,
		onSetRod,
		onSetBoron,
		onScram,
		onResetTrip,
		onToggleRun,
		onReset,
		onSetTimeScale,
		onConfigChange,
		onToggleAutoScram,
		autoScramEnabled
	}: Props = $props();

	// Local mirror for responsive sliders
	let rodShutdown = $state(0);
	let rodControl = $state(8);
	let rodRegulating = $state(15);
	let boronLocal = $state(1000);
	let fuelLocal = $state('UO2_3.5%');

	// Track last user change to prevent stale worker ticks from overwriting optimistic updates
	let lastRodChange = 0;
	let lastBoronChange = 0;

	$effect(() => {
		const now = performance.now();
		if (now - lastRodChange > 200) {
			rodShutdown = pwrState.rodPositions.shutdown * 100;
			rodControl = pwrState.rodPositions.control * 100;
			rodRegulating = pwrState.rodPositions.regulating * 100;
		}
		if (now - lastBoronChange > 200) {
			boronLocal = pwrState.boronPPM;
		}
	});

	function onRodInput(bank: string, value: number) {
		lastRodChange = performance.now();
		onSetRod(bank, value / 100);
	}

	function onBoronInput(value: number) {
		lastBoronChange = performance.now();
		onSetBoron(value);
	}

	// Svelte action: attaches non-passive wheel listener for fine slider control.
	// Without {passive:false}, browser ignores preventDefault() and page scrolls.
	function sliderWheel(node: HTMLInputElement, opts: { step: number; min: number; max: number; onChange: (v: number) => void }) {
		function handler(e: WheelEvent) {
			e.preventDefault();
			const current = parseFloat(node.value);
			const delta = e.deltaY > 0 ? -opts.step : opts.step;
			const next = clampNum(current + delta, opts.min, opts.max);
			node.value = String(next);
			opts.onChange(next);
		}
		node.addEventListener('wheel', handler, { passive: false });
		return {
			update(newOpts: typeof opts) { opts = newOpts; },
			destroy() { node.removeEventListener('wheel', handler); }
		};
	}

	function clampNum(v: number, lo: number, hi: number): number {
		return v < lo ? lo : v > hi ? hi : v;
	}

	function onFuelChange(fuel: string) {
		fuelLocal = fuel;
		onConfigChange({ fuel });
	}

	// Derived
	let powerPct = $derived((pwrState.n * 100).toFixed(1));
	let periodDisplay = $derived(
		!isFinite(pwrState.reactorPeriod) ? '∞' : pwrState.reactorPeriod > 9999 ? '∞' : pwrState.reactorPeriod.toFixed(1) + 's'
	);
	let keffBarColor = $derived(
		pwrState.kEff >= 1.05 ? '#ff6b2b' : pwrState.kEff >= 1.0 ? '#4ade80' : pwrState.kEff >= 0.95 ? '#f5c518' : '#00cfff'
	);
	let keffPct = $derived(Math.min(pwrState.kEff / 2, 1) * 100);

	let scramDisabled = $derived(pwrState.isScrammed && !pwrState.isTripped);
	let electricMW = $derived((pwrState.n * 3400 * 0.33).toFixed(0));
</script>

<div class="overlay" aria-label="PWR simulator controls">
	<div class="panel">
		<!-- Header -->
		<div class="panel-head">
			<span class="panel-title">PWR CONTROLS</span>
			<div class="status-dot" class:active={running} title={running ? 'Running' : 'Paused'}></div>
		</div>

		<!-- k-eff display -->
		<div class="keff-block" class:crit-glow={pwrState.kEff >= 1.0 && pwrState.kEff < 1.05}>
			<div class="keff-row">
				<span class="keff-label">k-effective</span>
				<span class="keff-value" style="color:{keffBarColor}">{pwrState.kEff.toFixed(4)}</span>
			</div>
			<div class="keff-bar-track">
				<div class="keff-bar-fill" style="width:{keffPct}%;background:{keffBarColor};box-shadow:0 0 8px {keffBarColor}55;"></div>
				<div class="keff-bar-critical-line" title="k=1.0"></div>
			</div>
			<div class="keff-sublabels">
				<span style="color:rgba(154,150,144,0.5)">0</span>
				<span style="color:{keffBarColor};font-size:0.58rem">{pwrState.kEff >= 1.05 ? 'SUPER' : pwrState.kEff >= 1.0 ? 'CRITICAL' : 'SUBCRIT'}</span>
				<span style="color:rgba(154,150,144,0.5)">2</span>
			</div>
		</div>

		<div class="divider"></div>

		<!-- Status readouts -->
		<div class="section-label">Reactor Status</div>
		<div class="status-grid">
			<div class="stat">
				<span class="stat-label">Power</span>
				<span class="stat-value" style="color:var(--orange)">{powerPct}%</span>
			</div>
			<div class="stat">
				<span class="stat-label">Period</span>
				<span class="stat-value">{periodDisplay}</span>
			</div>
			<div class="stat">
				<span class="stat-label">T<sub>fuel</sub></span>
				<span class="stat-value">{pwrState.fuelTempK.toFixed(0)} K</span>
			</div>
			<div class="stat">
				<span class="stat-label">T<sub>cool</sub></span>
				<span class="stat-value">{pwrState.coolantTempK.toFixed(0)} K</span>
			</div>
			<div class="stat">
				<span class="stat-label">Press</span>
				<span class="stat-value">{(pwrState.coolantPressurePa / 1e6).toFixed(1)} MPa</span>
			</div>
			<div class="stat">
				<span class="stat-label">Burnup</span>
				<span class="stat-value">{pwrState.burnupMWdPerKg.toFixed(2)}</span>
			</div>
			<div class="stat">
				<span class="stat-label">Electric</span>
				<span class="stat-value" style="color:#4ade80">{electricMW} MWe</span>
			</div>
		</div>

		<!-- Reactivity breakdown -->
		<div class="section-label">Reactivity (pcm)</div>
		<div class="reactivity-grid">
			{#each Object.entries(pwrState.reactivityBreakdown).filter(([k]) => k !== 'total') as [key, val]}
				<div class="rho-row">
					<span class="rho-label">{key}</span>
					<span class="rho-bar-track">
						<span class="rho-bar-fill" style="width:{Math.min(Math.abs(val as number) / 50, 100)}%;background:{val as number > 0 ? '#4ade80' : '#e8221a'};"></span>
					</span>
					<span class="rho-value" style="color:{val as number > 0 ? '#4ade80' : '#e8221a'}">{(val as number).toFixed(0)}</span>
				</div>
			{/each}
		</div>

		<div class="divider"></div>

		<!-- Rod controls -->
		<div class="section-label">Control Rods</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="rod-shutdown">
				Shutdown Bank
				<span class="badge" style="color:#e8221a;background:rgba(232,34,26,0.1);border-color:rgba(232,34,26,0.2);">{rodShutdown.toFixed(1)}%</span>
			</label>
			<input id="rod-shutdown" class="ctrl-slider rod-shutdown" type="range" min="0" max="100" step="0.1" bind:value={rodShutdown} oninput={() => onRodInput('shutdown', rodShutdown)} use:sliderWheel={{ step: 0.1, min: 0, max: 100, onChange: (v) => { rodShutdown = v; onRodInput('shutdown', v); } }} />
		</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="rod-control">
				Control Bank
				<span class="badge" style="color:#f5c518;background:rgba(245,197,24,0.1);border-color:rgba(245,197,24,0.2);">{rodControl.toFixed(1)}%</span>
			</label>
			<input id="rod-control" class="ctrl-slider rod-control" type="range" min="0" max="100" step="0.1" bind:value={rodControl} oninput={() => onRodInput('control', rodControl)} use:sliderWheel={{ step: 0.1, min: 0, max: 100, onChange: (v) => { rodControl = v; onRodInput('control', v); } }} />
		</div>

		<div class="ctrl-group">
			<label class="ctrl-label" for="rod-regulating">
				Regulating Bank
				<span class="badge" style="color:#00cfff;background:rgba(0,207,255,0.1);border-color:rgba(0,207,255,0.2);">{rodRegulating.toFixed(1)}%</span>
			</label>
			<input id="rod-regulating" class="ctrl-slider rod-regulating" type="range" min="0" max="100" step="0.1" bind:value={rodRegulating} oninput={() => onRodInput('regulating', rodRegulating)} use:sliderWheel={{ step: 0.1, min: 0, max: 100, onChange: (v) => { rodRegulating = v; onRodInput('regulating', v); } }} />
		</div>

		<div class="divider"></div>

		<!-- Boron control -->
		<div class="section-label">Chemical Shim</div>
		<div class="ctrl-group">
			<label class="ctrl-label" for="boron-slider">
				Boron
				<span class="badge">{boronLocal.toFixed(0)} ppm</span>
			</label>
			<input id="boron-slider" class="ctrl-slider boron" type="range" min="0" max="2500" step="1" bind:value={boronLocal} oninput={() => onBoronInput(boronLocal)} use:sliderWheel={{ step: 1, min: 0, max: 2500, onChange: (v) => { boronLocal = v; onBoronInput(v); } }} />
		</div>

		<div class="divider"></div>

		<!-- Fuel selector -->
		<div class="section-label">Fuel</div>
		<div class="ctrl-group">
			<select id="fuel-select" class="ctrl-select" bind:value={fuelLocal} onchange={() => onFuelChange(fuelLocal)}>
				<option value="UO2_2%">UO₂ (2% enriched)</option>
				<option value="UO2_3.5%">UO₂ (3.5% enriched)</option>
				<option value="UO2_5%">UO₂ (5% enriched)</option>
				<option value="MOX">MOX (PuO₂-UO₂)</option>
			</select>
		</div>

		<div class="divider"></div>

		<!-- Time scale -->
		<div class="section-label">Time Scale</div>
		<div class="btn-row ts-row">
			{#each [1, 10, 100, 1000] as factor}
				<button class="btn ts-btn" class:active-ts={timeScale === factor} onclick={() => onSetTimeScale(factor)}>
					{factor}x
				</button>
			{/each}
		</div>

		<div class="divider"></div>

		<!-- Action buttons -->
		<div class="btn-row">
			<button class="btn run" class:is-running={running} onclick={onToggleRun} title={running ? 'Pause' : 'Start'}>
				{running ? '⏸ Pause' : '▶ Start'}
			</button>
			<button class="btn reset-trip" onclick={onResetTrip} disabled={!pwrState.isTripped}>
				Reset Trip
			</button>
		</div>

		<div class="auto-scram-row">
			<span class="auto-scram-label">Auto-SCRAM</span>
			<button
				class="toggle-switch"
				class:active={autoScramEnabled}
				onclick={onToggleAutoScram}
				title={autoScramEnabled ? 'Auto-SCRAM enabled — click to disable' : 'Auto-SCRAM disabled — click to enable'}
				role="switch"
				aria-checked={autoScramEnabled}
			>
				<span class="toggle-knob"></span>
			</button>
		</div>

		<button class="btn scram-btn" onclick={onScram} disabled={scramDisabled} title="Emergency shutdown">
			⚠ SCRAM
		</button>

		<button class="btn reset" onclick={onReset} title="Reset simulation">
			↺ Reset Simulation
		</button>
	</div>
</div>

<style>
	.overlay {
		position: absolute;
		top: 0; left: 0; bottom: 0;
		display: flex;
		align-items: flex-start;
		padding: 1rem;
		z-index: 10;
		pointer-events: none;
	}

	.panel {
		pointer-events: all;
		width: 250px;
		background: rgba(6,7,10,0.88);
		backdrop-filter: blur(20px) saturate(1.4);
		border: 1px solid rgba(255,107,43,0.18);
		border-radius: 3px;
		padding: 1rem 1rem 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		box-shadow: 0 8px 48px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(255,255,255,0.03);
		max-height: calc(100vh - 2rem);
		overflow-y: auto;
		overflow-x: hidden;
		scrollbar-width: thin;
		scrollbar-color: #2a2a2a transparent;
	}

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
		width: 8px; height: 8px;
		border-radius: 50%;
		background: #2a2a2a;
		border: 1px solid #444;
	}
	.status-dot.active {
		background: #4ade80;
		box-shadow: 0 0 8px rgba(74,222,128,0.6);
		animation: dotBlink 1.4s ease-in-out infinite;
	}
	@keyframes dotBlink { 0%,100%{opacity:1} 50%{opacity:0.5} }

	.keff-block {
		background: rgba(255,255,255,0.025);
		border: 1px solid rgba(255,255,255,0.06);
		border-radius: 2px;
		padding: 0.55rem 0.65rem 0.45rem;
	}
	.keff-block.crit-glow {
		box-shadow: 0 0 16px rgba(74,222,128,0.12);
		border-color: rgba(74,222,128,0.2);
	}
	.keff-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 0.35rem;
	}
	.keff-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.58rem;
		letter-spacing: 0.12em;
		color: rgba(154,150,144,0.7);
		text-transform: uppercase;
	}
	.keff-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 1.25rem;
		font-weight: 400;
		line-height: 1;
	}
	.keff-bar-track {
		position: relative;
		height: 4px;
		background: rgba(255,255,255,0.07);
		border-radius: 2px;
		margin-bottom: 0.25rem;
	}
	.keff-bar-fill {
		height: 100%;
		border-radius: 2px;
		transition: width 0.3s ease, background 0.4s;
	}
	.keff-bar-critical-line {
		position: absolute;
		top: -3px; left: 50%;
		transform: translateX(-50%);
		width: 1px; height: 10px;
		background: rgba(255,255,255,0.35);
	}
	.keff-sublabels {
		display: flex;
		justify-content: space-between;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.54rem;
		letter-spacing: 0.08em;
	}

	.divider {
		height: 1px;
		background: rgba(255,255,255,0.05);
		margin: 0 -0.25rem;
	}

	.section-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.55rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: rgba(154,150,144,0.55);
	}

	/* Status grid */
	.status-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.25rem 0.6rem;
	}
	.stat {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.stat-label {
		font-size: 0.62rem;
		color: rgba(154,150,144,0.6);
		letter-spacing: 0.04em;
	}
	.stat-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.64rem;
		color: rgba(240,237,232,0.8);
	}

	/* Reactivity breakdown */
	.reactivity-grid {
		display: flex;
		flex-direction: column;
		gap: 0.12rem;
	}
	.rho-row {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.rho-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.52rem;
		color: rgba(154,150,144,0.5);
		width: 60px;
		text-align: right;
	}
	.rho-bar-track {
		flex: 1;
		height: 3px;
		background: rgba(255,255,255,0.05);
		border-radius: 1px;
		display: inline-block;
	}
	.rho-bar-fill {
		height: 100%;
		border-radius: 1px;
		display: block;
	}
	.rho-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.55rem;
		width: 36px;
	}

	/* Control groups */
	.ctrl-group {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.ctrl-label {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.7rem;
		color: rgba(240,237,232,0.72);
		cursor: default;
	}
	.badge {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.58rem;
		color: var(--orange, #ff6b2b);
		background: rgba(255,107,43,0.1);
		padding: 0.08rem 0.35rem;
		border-radius: 2px;
		border: 1px solid rgba(255,107,43,0.2);
	}

	.ctrl-slider {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 4px;
		border-radius: 2px;
		background: rgba(255,255,255,0.08);
		outline: none;
		cursor: pointer;
	}
	.ctrl-slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 13px; height: 13px;
		border-radius: 50%;
		background: var(--orange, #ff6b2b);
		box-shadow: 0 0 8px rgba(255,107,43,0.6);
		cursor: pointer;
	}
	.ctrl-slider.rod-shutdown::-webkit-slider-thumb { background: #e8221a; box-shadow: 0 0 8px rgba(232,34,26,0.6); }
	.ctrl-slider.rod-control::-webkit-slider-thumb { background: #f5c518; box-shadow: 0 0 8px rgba(245,197,24,0.6); }
	.ctrl-slider.rod-regulating::-webkit-slider-thumb { background: #00cfff; box-shadow: 0 0 8px rgba(0,207,255,0.6); }
	.ctrl-slider.boron::-webkit-slider-thumb { background: #a78bfa; box-shadow: 0 0 8px rgba(167,139,250,0.6); }

	.ctrl-select {
		background: rgba(255,255,255,0.04);
		border: 1px solid rgba(255,255,255,0.1);
		color: #f0ede8;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.65rem;
		padding: 0.3rem 0.5rem;
		border-radius: 2px;
		cursor: pointer;
		outline: none;
		width: 100%;
	}
	.ctrl-select:focus { border-color: rgba(255,107,43,0.4); }
	.ctrl-select option { background: #111; color: #f0ede8; }

	/* Buttons */
	.btn-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.4rem;
	}
	.btn-row.ts-row {
		grid-template-columns: repeat(4, 1fr);
	}

	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		padding: 0.45rem 0.5rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.65rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		border: 1px solid transparent;
		border-radius: 2px;
		cursor: pointer;
		transition: background 0.18s, box-shadow 0.18s, transform 0.1s;
	}
	.btn:active { transform: scale(0.97); }
	.btn:disabled { opacity: 0.3; cursor: not-allowed; transform: none; }

	.run {
		background: rgba(74,222,128,0.1);
		border-color: rgba(74,222,128,0.35);
		color: #4ade80;
	}
	.run:hover { background: rgba(74,222,128,0.18); box-shadow: 0 0 16px rgba(74,222,128,0.22); }
	.run.is-running {
		background: rgba(255,107,43,0.1);
		border-color: rgba(255,107,43,0.35);
		color: #ff6b2b;
	}

	.reset-trip {
		background: rgba(245,197,24,0.08);
		border-color: rgba(245,197,24,0.25);
		color: #f5c518;
		font-size: 0.58rem;
	}
	.reset-trip:hover:not(:disabled) { background: rgba(245,197,24,0.16); }

	/* Auto-scram toggle */
	.auto-scram-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.25rem 0;
	}
	.auto-scram-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.58rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(154,150,144,0.65);
	}
	.toggle-switch {
		position: relative;
		width: 36px;
		height: 20px;
		border-radius: 10px;
		background: rgba(255,255,255,0.08);
		border: 1px solid rgba(255,255,255,0.12);
		cursor: pointer;
		transition: background 0.2s, border-color 0.2s;
		padding: 0;
	}
	.toggle-switch.active {
		background: rgba(74,222,128,0.2);
		border-color: rgba(74,222,128,0.45);
		box-shadow: 0 0 10px rgba(74,222,128,0.2);
	}
	.toggle-knob {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: rgba(255,255,255,0.4);
		transition: transform 0.2s, background 0.2s;
	}
	.toggle-switch.active .toggle-knob {
		transform: translateX(16px);
		background: #4ade80;
		box-shadow: 0 0 6px rgba(74,222,128,0.6);
	}

	.scram-btn {
		width: 100%;
		background: rgba(232,34,26,0.15);
		border-color: rgba(232,34,26,0.5);
		color: #e8221a;
		font-size: 0.85rem;
		font-weight: 700;
		padding: 0.65rem;
		letter-spacing: 0.2em;
		animation: scramPulse 1.5s ease-in-out infinite;
	}
	.scram-btn:hover:not(:disabled) {
		background: rgba(232,34,26,0.3);
		box-shadow: 0 0 32px rgba(232,34,26,0.4);
	}
	.scram-btn:disabled {
		animation: none;
	}

	@keyframes scramPulse {
		0%,100% { box-shadow: 0 0 16px rgba(232,34,26,0.3); }
		50% { box-shadow: 0 0 32px rgba(232,34,26,0.55); }
	}

	.ts-btn {
		background: rgba(255,255,255,0.03);
		border-color: rgba(255,255,255,0.08);
		color: rgba(154,150,144,0.7);
		font-size: 0.56rem;
	}
	.ts-btn:hover { border-color: rgba(255,255,255,0.18); color: rgba(240,237,232,0.9); }
	.ts-btn.active-ts {
		background: rgba(0,207,255,0.12);
		border-color: rgba(0,207,255,0.35);
		color: #00cfff;
	}

	.reset {
		width: 100%;
		background: transparent;
		border-color: rgba(255,255,255,0.08);
		color: rgba(154,150,144,0.6);
		font-size: 0.58rem;
	}
	.reset:hover { border-color: rgba(255,255,255,0.18); color: rgba(240,237,232,0.8); background: rgba(255,255,255,0.04); }
</style>
