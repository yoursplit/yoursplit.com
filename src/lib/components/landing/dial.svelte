<!--
	The workout's rest dial, as the landing draws it: an arc that drains with the seconds left, around
	a raised disc holding the clock. `heat` lights the arc the way a week lights its one day. The clock
	takes the font size set on the dial.
-->
<script lang="ts">
	import Roll from '#lib/components/roll.svelte';
	import { cn } from '#lib/utils.ts';

	let {
		left,
		total,
		heat = false,
		instant = true,
		class: className
	}: { left: number; total: number; heat?: boolean; instant?: boolean; class?: string } = $props();

	const id = $props.id();
	const share = $derived(Math.min(1, left / total));
	// a full circle has no ends: round caps would overlap into a notch at twelve
	const full = $derived(share >= 0.985);
</script>

<div class={cn('relative grid aspect-square place-items-center', className)}>
	<svg viewBox="0 0 320 320" class="absolute inset-0 size-full -rotate-90 overflow-visible" fill="none" stroke-width="12" aria-hidden="true">
		{#if heat}
			<!-- a bright top running into a deep foot (turned a quarter, x runs from the foot to the top) -->
			<defs>
				<linearGradient id="heat-{id}" gradientUnits="userSpaceOnUse" x1="0" y1="160" x2="320" y2="160">
					<stop offset="0" style:stop-color="color-mix(in oklab, var(--brand) 88%, var(--brand-deep))" />
					<stop offset="0.42" style:stop-color="var(--brand)" />
					<stop offset="0.78" style:stop-color="color-mix(in oklab, var(--brand) 90%, var(--brand-tint))" />
					<stop offset="1" style:stop-color="color-mix(in oklab, var(--brand) 74%, var(--brand-tint))" />
				</linearGradient>
			</defs>
		{/if}
		<circle cx="160" cy="160" r="150" class="stroke-accent" />
		<circle
			cx="160"
			cy="160"
			r="150"
			pathLength="1"
			stroke-dasharray={full ? undefined : 1}
			stroke-dashoffset={full ? 0 : 1 - share}
			stroke-linecap={full ? 'butt' : 'round'}
			stroke={heat ? `url(#heat-${id})` : undefined}
			class={[
				'transition-[stroke-dashoffset] duration-1000 ease-linear',
				heat ? 'drop-shadow-[0_0_8px_color-mix(in_oklab,var(--brand)_35%,transparent)]' : 'stroke-foreground'
			]}
		/>
	</svg>
	<div class="absolute inset-[8.75%] grid place-items-center rounded-full bg-card shadow-floating">
		<span class="flex h-[1em] items-center leading-none font-medium tracking-[-0.04em]" aria-hidden="true">
			<Roll value={Math.floor(left / 60)} {instant} />
			<!-- the colon is its own narrow cell, raised to the figures' middle -->
			<span class="w-[0.28em] -translate-y-[0.06em] text-center tracking-normal">:</span>
			<Roll value={String(left % 60).padStart(2, '0')} {instant} />
		</span>
	</div>
</div>
