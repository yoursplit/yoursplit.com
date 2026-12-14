<!--
	The six accent colours as round swatches, with a ring of ink that slides to the chosen one.
	The caller supplies the radio items (a menu's or a plain radio group's) through `item`, and
	calls `applyAccent` when the choice changes (moving its ring back if that returns false).
-->
<script lang="ts" module>
	import { toast } from 'svelte-sonner';
	import { setAccent } from '#lib/account.remote.ts';
	import type { Accent } from '#lib/accents.ts';

	/** Wears the colour at once and saves it. If saving fails it puts the old colour back and returns false. */
	export async function applyAccent(accent: Accent) {
		const html = document.documentElement;
		const previous = html.dataset.accent;
		html.dataset.accent = accent;
		try {
			await setAccent(accent);
			return true;
		} catch {
			if (previous) html.dataset.accent = previous;
			toast.error("Couldn't save your colour");
			return false;
		}
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ACCENTS } from '#lib/accents.ts';

	let { value, item }: { value: string; item: Snippet<[Accent, Record<string, string>]> } = $props();
</script>

<div class="relative flex gap-3 [--step:2.5rem] pointer-coarse:gap-3.5 pointer-coarse:[--step:3.125rem]">
	{#each ACCENTS as id (id)}
		{@render item(id, {
			'data-accent': id,
			'aria-label': id[0].toUpperCase() + id.slice(1),
			class:
				'swatch size-7 shrink-0 cursor-pointer rounded-full outline-none transition-[scale] duration-150 ease-out hover:scale-108 active:scale-94 pointer-coarse:size-9'
		})}
	{/each}
	<span
		class="pointer-events-none absolute -top-1 -left-1 size-9 rounded-full ring-2 ring-foreground transition-transform duration-300 ease-spring pointer-coarse:size-11"
		style:transform="translateX(calc({ACCENTS.indexOf(value as Accent)} * var(--step)))"
	></span>
</div>

<style>
	/* Each swatch carries its own data-accent, so it paints its own colour whatever the page wears. */
	:global(.swatch) {
		background: linear-gradient(to bottom, color-mix(in oklab, var(--brand-l) 82%, white), var(--brand-l) 60%);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 40%),
			inset 0 0 0 1px rgb(0 0 0 / 8%);
	}
	:global(.dark .swatch) {
		background: linear-gradient(to bottom, color-mix(in oklab, var(--brand-d) 82%, white), var(--brand-d) 60%);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 30%),
			inset 0 0 0 1px rgb(255 255 255 / 6%);
	}
	:global(.swatch:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 6px;
	}
</style>
