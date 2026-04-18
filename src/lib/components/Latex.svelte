<script lang="ts">
	let { mathContent = '' }: { mathContent?: string } = $props();
</script>

<div class="prose max-w-none prose-invert">
	{@html mathContent}
</div>

<style>
	/* KaTeX specific styling for dark theme */
	:global(.katex) {
		color: #ffd54f;
		font-size: 1.1em;
	}

	:global(.katex-display) {
		margin: 1em 0;
		padding: 0.5em;
		border-left: 3px solid #ff7a18;
		background-color: rgba(255, 122, 24, 0.05);
	}

	:global(.prose pre) {
		background-color: #1a1a1a;
		border: 1px solid #333;
	}
</style>
