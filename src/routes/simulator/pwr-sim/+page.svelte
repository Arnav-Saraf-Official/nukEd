<script>
	import PwrSim from '$lib/components/pwrSim/PwrSim.svelte';
</script>

<svelte:head>
	<title>PWR Reactor Simulator — NukEd</title>
	<meta name="description" content="Interactive pressurized water reactor simulator with point kinetics, thermal-hydraulics, and fission product poisoning" />
</svelte:head>

<div class="bg-base-900 flex h-screen w-full flex-col">

	<div class="flex-1 overflow-hidden">
		<PwrSim />
	</div>
</div>
