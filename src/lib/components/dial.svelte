<!--
	The workout's dial: an arc around a raised disc. `fraction` (0 to 1) is how much of the ring the
	arc covers; it moves a second at a time, or quickly when `fast`. The arc is the brand colour, lit
	the way a week lights its one day (`heat`), or ink. `--track` recolours the empty ring. The middle
	holds `children`, at the font size set on the dial.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '#lib/utils.ts';

  let {
    fraction,
    arc = 'brand',
    fast = false,
    class: className,
    children,
  }: {
    fraction: number;
    arc?: 'brand' | 'heat' | 'ink';
    fast?: boolean;
    class?: string;
    children: Snippet;
  } = $props();

  const id = $props.id();
  // a full circle has no ends: round caps would overlap into a notch at twelve
  const full = $derived(fraction >= 0.985);
</script>

<div class={cn('relative grid aspect-square place-items-center', className)}>
  <svg
    viewBox="0 0 320 320"
    class="absolute inset-0 size-full -rotate-90 overflow-visible"
    fill="none"
    stroke-width="12"
    aria-hidden="true"
  >
    {#if arc === 'heat'}
      <!-- a bright top running into a deep foot (turned a quarter, x runs from the foot to the top) -->
      <defs>
        <linearGradient
          id="heat-{id}"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="160"
          x2="320"
          y2="160"
        >
          <stop
            offset="0"
            style:stop-color="color-mix(in oklab, var(--brand) 88%, var(--brand-deep))"
          />
          <stop offset="0.42" style:stop-color="var(--brand)" />
          <stop
            offset="0.78"
            style:stop-color="color-mix(in oklab, var(--brand) 90%, var(--brand-tint))"
          />
          <stop
            offset="1"
            style:stop-color="color-mix(in oklab, var(--brand) 74%, var(--brand-tint))"
          />
        </linearGradient>
      </defs>
    {/if}
    <circle cx="160" cy="160" r="150" class="stroke-[color:var(--track,var(--accent))]" />
    <circle
      cx="160"
      cy="160"
      r="150"
      pathLength="1"
      stroke-dasharray={full ? undefined : 1}
      stroke-dashoffset={full ? 0 : 1 - fraction}
      stroke-linecap={full ? 'butt' : 'round'}
      stroke={arc === 'heat' ? `url(#heat-${id})` : undefined}
      class={[
        'transition-[stroke-dashoffset]',
        fast ? 'duration-420 ease-out' : 'duration-1000 ease-linear',
        arc === 'brand' &&
          'stroke-brand lg:drop-shadow-[0_0_6px_color-mix(in_oklab,var(--brand)_30%,transparent)]',
        arc === 'heat' && 'drop-shadow-[0_0_8px_color-mix(in_oklab,var(--brand)_35%,transparent)]',
        arc === 'ink' && 'stroke-foreground',
      ]}
    />
  </svg>
  <div
    class="absolute inset-[8.75%] flex flex-col items-center justify-center gap-3 rounded-full bg-card shadow-floating"
  >
    {@render children()}
  </div>
</div>
