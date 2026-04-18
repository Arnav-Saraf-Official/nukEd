<script>
	import { page } from '$app/stores';

	let data;
	export { data };
</script>

<div class="bg-base-900 flex min-h-screen text-white">
	<!-- Sidebar Navigation -->
	<aside
		class="border-nuclear-orange fixed top-0 left-0 h-screen w-64 overflow-y-auto border-r bg-gray-900 p-6"
	>
		<h2 class="text-nuclear-orange mb-6 text-xl font-bold">Learning Path</h2>
		<nav class="space-y-3">
			<a href="/docs/atomic-basics" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				1. Atomic Basics
			</a>
			<a href="/docs/binding-energy" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				2. Binding Energy & Fission
			</a>
			<a href="/docs/neutron-lifecycle" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				3. Neutron Lifecycle
			</a>
			<a href="/docs/reactor-control" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				4. Reactor Control Dynamics
			</a>
			<a href="/docs/moderators" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				5. Moderators & Absorption
			</a>
			<a href="/docs/safety-systems" class="block rounded px-3 py-2 text-sm hover:bg-gray-800">
				6. Safety & SCRAM Systems
			</a>
		</nav>
	</aside>

	<!-- Main Content -->
	<main class="ml-64 p-12">
		<slot />
	</main>
</div>

<style>
	aside {
		scroll-behavior: smooth;
	}
</style>
