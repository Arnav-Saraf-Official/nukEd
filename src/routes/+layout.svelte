<script lang="ts">
	import '../app.css';
	import Cursor from '$lib/components/Cursor.svelte';

	const { children } = $props();
</script>

<Cursor />

{@render children()}
