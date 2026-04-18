<script>
	import SceneCycler from '$lib/components/SceneCycler.svelte';
	import Footer from '$lib/components/Footer.svelte';
	const topics = [
		{
			href: '/learn/atomic-structure',
			tag: 'Foundations',
			title: 'Atomic Structure',
			desc: 'Protons, neutrons, electrons — the building blocks and the forces that bind them.'
		},
		{
			href: '/learn/radioactive-decay',
			tag: 'Decay',
			title: 'Radioactive Decay',
			desc: 'Alpha, beta, gamma — modes of decay, half-lives, and the chart of nuclides.'
		},
		{
			href: '/learn/fission',
			tag: 'Fission',
			title: 'Nuclear Fission',
			desc: 'How heavy nuclei split, release energy, and sustain chain reactions.'
		},
		{
			href: '/learn/cross-sections',
			tag: 'Data',
			title: 'Neutron Cross-Sections',
			desc: 'What cross-sections measure, why they depend on energy, and how they drive reactor design.'
		},
		{
			href: '/learn/criticality',
			tag: 'Reactor Physics',
			title: 'Criticality & k-effective',
			desc: 'The conditions under which a chain reaction becomes self-sustaining.'
		},
		{
			href: '/learn/doppler',
			tag: 'Feedback',
			title: 'Doppler Broadening',
			desc: 'How temperature broadens absorption resonances and provides inherent reactor safety.'
		}
	];

	const dataPoints = [
		{ value: '118', label: 'Known Elements' },
		{ value: '3000+', label: 'Known Isotopes' },
		{ value: '~200 MeV', label: 'Energy per U-235 Fission' },
		{ value: '10⁻²⁴ cm²', label: 'Unit of a Barn (cross-section)' }
	];
</script>

<svelte:head>
	<title>NukEd</title>
	<meta
		name="description"
		content="Explore nuclear and atomic physics through interactive simulations and in-depth educational content."
	/>
</svelte:head>

<section class="hero" aria-label="Hero">
	<SceneCycler cycleDuration={22000} fadeDuration={2200} enabledScenes={['ParticleField']} />

	<div class="hero-overlay" aria-hidden="true"></div>

	<div class="hero-content">
		<p class="hero-eyebrow">An Interactive Site for all Things Nuclear</p>

		<h1 class="hero-title">
			Nuk<span class="hero-title-accent">Ed</span>
		</h1>

		<p class="hero-subtitle">
			From quantum probability to chain reactions —<br />
			explore the forces that define matter and energy.
		</p>

		<div class="hero-cta">
			<a href="#learn" class="btn-primary">Begin Learning</a>
			<a href="/simulator" class="btn-ghost">Open Simulator</a>
		</div>

		<!-- Scroll hint -->
		<br /><br /><br /><br /><br /><br />
		<div class="scroll-hint" aria-hidden="true">
			<span class="scroll-line"></span>
			<span class="scroll-label">Scroll</span>
		</div>
	</div>
</section>

<!-- ═══════════════════════════════════════════════════
     CONTENT — off-black sections below hero
═══════════════════════════════════════════════════ -->
<main id="learn">
	<!-- Topic cards row -->
	<section class="content-section topics-section">
		<div class="section-inner">
			<h2 class="section-heading">Core Concepts</h2>
			<p class="section-subheading">
				Rigorous, accessible articles on the physics that powers stars and reactors.
			</p>

			<div class="topic-grid">
				{#each topics as topic}
					<a href={topic.href} class="topic-card">
						<span class="topic-tag">{topic.tag}</span>
						<h3 class="topic-title">{topic.title}</h3>
						<p class="topic-desc">{topic.desc}</p>
						<span class="topic-arrow">→</span>
					</a>
				{/each}
			</div>
		</div>
	</section>

	<!-- Simulator callout -->
	<section class="content-section sim-callout-section">
		<div class="section-inner sim-callout">
			<div class="sim-callout-text">
				<span class="overline">Interactive</span>
				<h2 class="section-heading">The Reactor Simulator</h2>
				<p>
					Control temperature, fuel composition, and neutron flux inside a contained fission
					environment. Watch k-effective respond in real time as you adjust parameters.
				</p>
				<a href="/simulator" class="btn-primary">Launch Simulator</a>
			</div>
			<div class="sim-callout-preview" aria-hidden="true">
				<!-- Decorative atom rings -->
				<div class="atom-decor">
					<div class="orbit orbit-1"></div>
					<div class="orbit orbit-2"></div>
					<div class="orbit orbit-3"></div>
					<div class="nucleus"></div>
				</div>
			</div>
		</div>
	</section>

	<!-- Data strip -->
	<section class="content-section data-strip-section">
		<div class="section-inner data-strip">
			{#each dataPoints as dp}
				<div class="data-item">
					<span class="data-value">{dp.value}</span>
					<span class="data-label">{dp.label}</span>
				</div>
			{/each}
		</div>
	</section>
</main>
<Footer />

<style>
	.hero {
		position: relative;
		width: 100%;
		height: 100svh;
		min-height: 600px;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		background: #000;
	}

	.hero-overlay {
		position: absolute;
		inset: 0;
		background: var(--hero-overlay);
		z-index: 1;
		pointer-events: none;
	}

	.hero-content {
		position: relative;
		z-index: 2;
		text-align: center;
		padding: 0 1.5rem;
		max-width: 780px;
	}

	.hero-eyebrow {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.7rem;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--orange);
		margin-bottom: 1.4rem;
		opacity: 0;
		animation: fadeUp 0.8s 0.3s forwards;
	}

	.hero-title {
		font-family: 'Lato', sans-serif;
		font-weight: 100;
		font-size: clamp(3.8rem, 10vw, 8.5rem);
		letter-spacing: 0.01em;
		line-height: 1;
		color: var(--text-primary);
		margin-bottom: 1.6rem;
		opacity: 0;
		animation: fadeUp 0.9s 0.55s forwards;
	}

	.hero-title-accent {
		color: var(--orange);
		font-weight: 300;
	}

	.hero-subtitle {
		font-family: 'Lato', sans-serif;
		font-weight: 300;
		font-size: clamp(0.95rem, 2vw, 1.15rem);
		color: rgba(240, 237, 232, 0.62);
		letter-spacing: 0.03em;
		line-height: 1.8;
		margin-bottom: 2.8rem;
		opacity: 0;
		animation: fadeUp 0.9s 0.75s forwards;
	}

	.hero-cta {
		display: flex;
		gap: 1rem;
		justify-content: center;
		flex-wrap: wrap;
		opacity: 0;
		animation: fadeUp 0.9s 0.95s forwards;
	}

	.scroll-hint {
		position: absolute;
		bottom: 2.5rem;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		opacity: 0;
		animation: fadeIn 1s 1.8s forwards;
	}

	.scroll-line {
		display: block;
		width: 1px;
		height: 44px;
		background: linear-gradient(to bottom, transparent, rgba(255, 107, 43, 0.6));
		animation: scrollPulse 2s 2s infinite;
	}

	.scroll-label {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.6rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: rgba(255, 107, 43, 0.5);
	}

	/* ── Buttons ── */
	.btn-primary {
		display: inline-block;
		padding: 0.75rem 2rem;
		background: var(--orange);
		color: #000;
		font-family: 'Lato', sans-serif;
		font-weight: 400;
		font-size: 0.85rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		text-decoration: none;
		transition:
			background 0.2s,
			box-shadow 0.2s;
	}
	.btn-primary:hover {
		background: #ff8c4a;
		box-shadow: var(--glow-orange);
	}

	.btn-ghost {
		display: inline-block;
		padding: 0.75rem 2rem;
		border: 1px solid rgba(255, 107, 43, 0.4);
		color: var(--orange);
		font-family: 'Lato', sans-serif;
		font-weight: 300;
		font-size: 0.85rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		text-decoration: none;
		transition:
			border-color 0.2s,
			color 0.2s,
			box-shadow 0.2s;
	}
	.btn-ghost:hover {
		border-color: var(--orange);
		box-shadow: var(--glow-orange);
	}

	/* ── Content sections ── */
	.content-section {
		background-color: var(--bg-content);
	}

	.section-inner {
		max-width: 1100px;
		margin: 0 auto;
		padding: 5rem 2rem;
	}

	.section-heading {
		font-family: 'Lato', sans-serif;
		font-weight: 100;
		font-size: clamp(1.8rem, 4vw, 3rem);
		letter-spacing: 0.04em;
		color: var(--text-primary);
		margin-bottom: 0.75rem;
	}

	.section-subheading {
		font-size: 0.95rem;
		color: var(--text-secondary);
		margin-bottom: 3rem;
		max-width: 540px;
	}

	/* ── Topic grid ── */
	.topic-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 1px;
		background: #1a1a1a;
		border: 1px solid #1a1a1a;
	}

	.topic-card {
		position: relative;
		display: flex;
		flex-direction: column;
		padding: 2rem;
		background: var(--bg-content);
		text-decoration: none;
		transition: background 0.2s;
		overflow: hidden;
	}
	.topic-card:hover {
		background: #161616;
	}
	.topic-card:hover .topic-arrow {
		color: var(--orange);
		transform: translateX(4px);
	}
	.topic-card::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 2px;
		height: 0;
		background: var(--orange);
		transition: height 0.3s;
	}
	.topic-card:hover::before {
		height: 100%;
	}

	.topic-tag {
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.65rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--orange);
		margin-bottom: 0.75rem;
	}

	.topic-title {
		font-family: 'Lato', sans-serif;
		font-weight: 300;
		font-size: 1.15rem;
		letter-spacing: 0.03em;
		color: var(--text-primary);
		margin-bottom: 0.6rem;
	}

	.topic-desc {
		font-size: 0.85rem;
		color: var(--text-secondary);
		line-height: 1.65;
		flex: 1;
	}

	.topic-arrow {
		margin-top: 1.2rem;
		font-size: 1rem;
		color: var(--text-dim);
		transition:
			color 0.2s,
			transform 0.2s;
		align-self: flex-start;
	}

	/* ── Simulator callout ── */
	.sim-callout-section {
		background-color: #0d0d0d;
		border-top: 1px solid #1a1a1a;
		border-bottom: 1px solid #1a1a1a;
	}

	.sim-callout {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 4rem;
		align-items: center;
	}
	@media (max-width: 700px) {
		.sim-callout {
			grid-template-columns: 1fr;
		}
		.sim-callout-preview {
			display: none;
		}
	}

	.sim-callout-text .overline {
		display: block;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.65rem;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--cherenkov);
		margin-bottom: 0.75rem;
	}
	.sim-callout-text p {
		color: var(--text-secondary);
		font-size: 0.95rem;
		line-height: 1.75;
		margin: 1rem 0 2rem;
		max-width: 460px;
	}

	/* Decorative atom */
	.sim-callout-preview {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 200px;
		height: 200px;
		flex-shrink: 0;
	}

	.atom-decor {
		position: relative;
		width: 140px;
		height: 140px;
	}

	.orbit {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		border: 1px solid rgba(0, 207, 255, 0.18);
		animation: spin 8s linear infinite;
	}
	.orbit-1 {
		animation-duration: 6s;
		width: 60%;
		height: 60%;
		top: 20%;
		left: 20%;
		border-color: rgba(255, 107, 43, 0.25);
	}
	.orbit-2 {
		animation-duration: 9s;
		animation-direction: reverse;
		border-color: rgba(0, 207, 255, 0.2);
	}
	.orbit-3 {
		animation-duration: 14s;
		width: 80%;
		height: 80%;
		top: 10%;
		left: 10%;
		border-color: rgba(245, 197, 24, 0.15);
	}

	.nucleus {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: radial-gradient(circle, var(--orange) 0%, #a03000 100%);
		box-shadow: var(--glow-orange);
	}

	/* ── Data strip ── */
	.data-strip {
		padding: 3.5rem 2rem;
	}

	.data-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 3rem;
		justify-content: space-between;
	}

	.data-item {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.data-value {
		font-family: 'JetBrains Mono', monospace;
		font-size: clamp(1.4rem, 3vw, 2rem);
		color: var(--orange);
		letter-spacing: 0.04em;
	}

	.data-label {
		font-size: 0.78rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-secondary);
	}

	/* ── Animations ── */
	@keyframes fadeUp {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes scrollPulse {
		0%,
		100% {
			opacity: 0.4;
			transform: scaleY(1);
		}
		50% {
			opacity: 1;
			transform: scaleY(1.1);
		}
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
</style>
