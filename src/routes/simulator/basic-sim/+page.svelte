<script>
	import BasicSim from '$lib/components/basicSim/BasicSim.svelte';
</script>

<svelte:head>
	<title>Nuclear Reactor Simulator</title>
	<meta name="description" content="Interactive Monte Carlo neutron transport simulator" />
</svelte:head>

<div class="bg-base-900 flex h-screen w-full flex-col">
	<header
		class="border-nuclear-orange/30 bg-base-900/80 relative z-10 border-b p-4 shadow-[0_4px_20px_rgba(255,90,0,0.15)] backdrop-blur-md"
	>
		<h1
			class="font-inter text-nuclear-orange text-2xl font-bold drop-shadow-[0_0_8px_rgba(255,90,0,0.8)]"
		>
			Interactive Simulator
		</h1>
		<p class="font-lato text-plasma-yellow/80 text-sm">Monte Carlo neutron transport simulation</p>
	</header>

	<div class="flex-1 overflow-hidden">
		<BasicSim />
	</div>
</div>
