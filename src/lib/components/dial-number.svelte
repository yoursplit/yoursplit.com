<!--
	The number in the middle of a dial: rolling tabular figures (so 1:11 and 1:59 are one width), the
	colon a narrow cell raised to the figures' centre, and an optional unit on the baseline. Set its
	size with a text size class.
-->
<script lang="ts">
  import Roll from '#lib/components/roll.svelte';
  import { cn } from '#lib/utils.ts';

  let {
    value,
    unit,
    instant = false,
    class: className,
  }: { value: number | string; unit?: string; instant?: boolean; class?: string } = $props();
</script>

<span
  class={cn(
    'numeral flex h-[1em] items-end leading-none font-medium tracking-[-0.04em] tabular-nums',
    className,
  )}
>
  <Roll {value} {instant} />
  {#if unit}
    <!-- 0.1em of the numeral, then the unit at its own size -->
    <span class="mb-[0.1em] ml-1.5">
      <span class="block text-xl leading-none font-medium tracking-[-0.02em] text-muted-foreground">
        {unit}
      </span>
    </span>
  {/if}
</span>

<style>
  .numeral :global(span[aria-hidden='true']:not(.inline-block)) {
    display: inline-block;
    width: 0.28em;
    letter-spacing: 0;
    text-align: center;
    translate: 0 -0.06em;
  }
</style>
