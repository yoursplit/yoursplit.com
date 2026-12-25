<!--
	A number between two round buttons, in a well. Press a side for one step; hold it and the
	steps repeat, faster after two seconds. The value rolls, and jumps once it repeats.
-->
<script lang="ts">
  import MinusIcon from '@lucide/svelte/icons/minus';
  import PlusIcon from '@lucide/svelte/icons/plus';
  import Roll from '#lib/components/roll.svelte';
  import { plural } from '#lib/split.ts';

  let {
    value = $bindable(),
    min,
    max,
    unit,
  }: { value: number; min: number; max: number; unit: string } = $props();

  let timer: ReturnType<typeof setTimeout> | undefined;
  let fast = $state(false);

  function step(by: number) {
    const next = Math.min(max, Math.max(min, value + by));
    if (next === value) return stop();
    value = next;
  }

  function hold(by: number) {
    stop();
    step(by);
    const began = Date.now();
    const again = () => {
      fast = true;
      step(by);
      if (timer) timer = setTimeout(again, Date.now() - began > 2000 ? 40 : 80);
    };
    timer = setTimeout(again, 400);
  }

  function stop() {
    clearTimeout(timer);
    timer = undefined;
    fast = false;
  }
</script>

{#snippet side(by: number)}
  <button
    type="button"
    aria-label="{by > 0 ? 'More' : 'Fewer'} {unit}s"
    class="grid size-11 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full bg-raised shadow-raised transition-[scale,opacity] duration-150 ease-out select-none [-webkit-touch-callout:none] active:scale-92 data-end:opacity-40"
    data-end={(by > 0 ? value >= max : value <= min) || undefined}
    onpointerdown={(event) => event.button === 0 && hold(by)}
    onpointerup={stop}
    onpointerleave={stop}
    onpointercancel={stop}
    oncontextmenu={(event) => event.preventDefault()}
    onclick={(event) => event.detail === 0 && step(by)}
  >
    {#if by > 0}
      <PlusIcon class="size-4 stroke-2" />
    {:else}
      <MinusIcon class="size-4 stroke-2" />
    {/if}
  </button>
{/snippet}

<div
  role="group"
  aria-label="{unit}s"
  class="flex h-14 items-center rounded-[18px] bg-muted px-1.5 shadow-well"
>
  {@render side(-1)}
  <span
    class="flex flex-1 items-baseline justify-center gap-[5px] font-label tracking-[-0.01em]"
    aria-live="polite"
  >
    <Roll {value} instant={fast} />
    <span class="text-muted-foreground">{plural(value, unit)}</span>
  </span>
  {@render side(1)}
</div>
