<!--
	The hero's object: one split, working. The week switches days, the first three lifts tick, and
	on a first visit the card ticks its own second set once, a moment after it arrives.
-->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { quintOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { page } from '$app/state';
  import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
  import CopyButton from '#lib/components/copy-button.svelte';
  import Roll from '#lib/components/roll.svelte';
  import Tick from '#lib/components/tick.svelte';
  import Week from '#lib/components/week.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { target, type Day } from '#lib/split.ts';

  let {
    name,
    path,
    days,
    rest,
    autoplay,
  }: {
    name: string;
    path: string;
    days: Day[];
    /** What a rest day says. */
    rest: string;
    autoplay: boolean;
  } = $props();

  const SHOWN = 3;

  let day = $state(0);
  let dir = $state(1);
  let hot = $state<number | null>(null);
  let done = $state<Record<string, boolean>>({ '0-0': true });
  let touched = false;

  const lifts = $derived(days[day].exercises);
  const count = $derived(lifts.filter((_, k) => done[`${day}-${k}`]).length);
  const more = $derived(Math.max(0, lifts.length - SHOWN));

  function pick(next: number) {
    touched = true;
    dir = next > day ? 1 : -1;
    hot = null;
    day = next;
  }

  function toggle(key: string) {
    touched = true;
    if (!done[key]) navigator.vibrate?.(8);
    done[key] = !done[key];
  }

  function play() {
    if (!autoplay) return;
    const timer = setTimeout(() => {
      if (!touched) done['0-1'] = true;
    }, 1200);
    return () => clearTimeout(timer);
  }

  const swap = (node: Element, { x, duration }: { x: number; duration: number }) =>
    fly(node, { x, duration: prefersReducedMotion.current ? 0 : duration, easing: quintOut });
</script>

<article
  class="relative grid grid-cols-[minmax(0,1fr)] rounded-card bg-card p-2 shadow-overlay md:p-3 lg:w-[520px]"
  aria-label={name}
  {@attach play}
>
  <Week {days} bind:selected={() => day, pick} {hot} class="pt-3 [--bar-w:44px] [--cap:100px]" />

  <div class="grid">
    {#key day}
      <div
        class="col-start-1 row-start-1"
        in:swap={{ x: dir * 8, duration: 200 }}
        out:swap={{ x: dir * -8, duration: 100 }}
      >
        <header class="flex items-baseline justify-between gap-3 px-3 pt-5 pb-2">
          <h2 class="text-xl leading-tight font-semibold tracking-[-0.03em]">
            {days[day].title || 'Rest'}
          </h2>
          {#if lifts.length}
            <span class="font-mono text-xs leading-none text-muted-foreground">
              <Roll value={count} />/{lifts.length}
            </span>
          {/if}
        </header>
        {#if lifts.length}
          <div class="grid min-h-39">
            {#each lifts.slice(0, SHOWN) as lift, k (lift.id)}
              {const key = $derived(`${day}-${k}`)}
              <button
                type="button"
                role="checkbox"
                aria-checked={!!done[key]}
                class="group flex min-h-13 cursor-pointer touch-manipulation items-center gap-3 rounded-lg px-3 text-left font-label tracking-[-0.01em] transition-colors duration-150 ease-out hover:bg-muted active:bg-muted"
                onpointerenter={(event) => event.pointerType === 'mouse' && (hot = k)}
                onpointerleave={() => (hot = null)}
                onclick={() => toggle(key)}
              >
                <span class="transition-transform duration-150 ease-out group-active:scale-90">
                  <Tick checked={!!done[key]} />
                </span>
                <span
                  class="min-w-0 flex-1 truncate transition-colors duration-180 ease-out group-aria-checked:text-faint-foreground"
                >
                  {lift.name}
                </span>
                <span class="font-mono text-xs leading-none text-muted-foreground">
                  {target(lift)}
                </span>
              </button>
            {/each}
          </div>
        {:else}
          <p class="grid min-h-39 content-center px-3 text-muted-foreground">{rest}</p>
        {/if}
      </div>
    {/key}
  </div>

  <footer class="flex items-center justify-between pt-3 pl-3">
    <CopyButton url={new URL(path, page.url.origin).href} />
    <Button href="/browse" variant="quiet">
      {#if more}{more} more{/if}
      <span class="sr-only">Browse splits</span>
      <ArrowRightIcon />
    </Button>
  </footer>
</article>
