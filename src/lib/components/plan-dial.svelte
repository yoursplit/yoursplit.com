<!--
	A day's session as a dial you could hold: one arc per lift, as long as its share of the day's
	sets, drawn in from twelve o'clock. The lift that is up is lit in the brand colour (or the row
	under the pointer, `hot`); sets already done fill their arc in ink. The middle holds `children`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Exercise } from '#lib/split.ts';

  let {
    exercises,
    done = () => 0,
    up = null,
    hot = null,
    children,
  }: {
    exercises: Exercise[];
    /** Sets done of a lift. */
    done?: (exercise: Exercise) => number;
    up?: number | null;
    hot?: number | null;
    children: Snippet;
  } = $props();

  const id = $props.id();
  // the space between two lifts, as a share of the circle; the round caps take about half of it
  const GAP = 22 / (2 * Math.PI * 150);

  const arcs = $derived.by(() => {
    const total = exercises.reduce((sum, exercise) => sum + exercise.sets, 0) || 1;
    const room = 1 - GAP * exercises.length;
    let at = GAP / 2;
    return exercises.map((exercise) => {
      const length = (room * exercise.sets) / total;
      const arc = {
        id: exercise.id,
        start: at,
        length,
        done: (length * done(exercise)) / exercise.sets,
      };
      at += length + GAP;
      return arc;
    });
  });
</script>

<div
  class="relative grid aspect-square w-[min(100%-2rem,20rem)] place-items-center rounded-full bg-card shadow-dial md:w-[min(100%,25rem)] lg:w-130"
  data-hot={hot !== null || undefined}
>
  <svg
    viewBox="0 0 320 320"
    class="absolute inset-0 size-full -rotate-90 overflow-visible p-[4.5%]"
    aria-hidden="true"
  >
    <!-- the grey arcs share one light from above, as the week's bars do (the svg is turned a quarter,
		     so its x axis runs from the foot to the top) -->
    <defs>
      <linearGradient
        id="ramp-{id}"
        gradientUnits="userSpaceOnUse"
        x1="0"
        y1="160"
        x2="320"
        y2="160"
      >
        <stop offset="0" class="foot" />
        <stop offset="1" class="top" />
      </linearGradient>
    </defs>
    <circle class="groove" cx="160" cy="160" r="150" />
    {#each arcs as arc, i (arc.id)}
      <circle
        class="arc"
        style:--ramp="url(#ramp-{id})"
        style:--i={i}
        data-up={i === up || undefined}
        data-hot={i === hot || undefined}
        data-quiet={(hot !== null && i !== hot) || undefined}
        cx="160"
        cy="160"
        r="150"
        pathLength="1"
        stroke-dasharray="{arc.length} 1"
        stroke-dashoffset={-arc.start}
      />
    {/each}
    {#each arcs as arc (arc.id)}
      {#if arc.done > 0}
        <circle
          class="done"
          cx="160"
          cy="160"
          r="150"
          pathLength="1"
          stroke-dasharray="{arc.done} 1"
          stroke-dashoffset={-arc.start}
        />
      {/if}
    {/each}
  </svg>
  <div
    class="absolute inset-[19%] flex flex-col items-center justify-center gap-4 rounded-full bg-card md:gap-6"
  >
    {@render children()}
  </div>
</div>

<style>
  circle {
    fill: none;
    stroke-width: 14;
    stroke-linecap: round;
  }
  .groove {
    stroke: var(--card);
    stroke-width: 26;
    filter: drop-shadow(0 0 0.5px color-mix(in oklab, var(--foreground) 10%, transparent));
  }
  :global(.dark) .groove {
    stroke: var(--muted);
    filter: none;
  }
  .top {
    stop-color: color-mix(in oklab, var(--ramp-mid) 50%, var(--ramp-light));
  }
  .foot {
    stop-color: color-mix(in oklab, var(--ramp-mid) 70%, var(--ramp-deep));
  }
  /* on black the ramp runs the other way; the light still falls from above */
  :global(.dark) .top {
    stop-color: color-mix(in oklab, var(--ramp-mid) 70%, var(--ramp-deep));
  }
  :global(.dark) .foot {
    stop-color: color-mix(in oklab, var(--ramp-mid) 60%, var(--ramp-light));
  }
  .arc {
    stroke: var(--ramp);
    animation: draw 500ms var(--ease-out) both;
    animation-delay: calc(80ms + var(--i) * 50ms);
    transition:
      stroke 180ms var(--ease-out),
      opacity 180ms var(--ease-out),
      filter 180ms var(--ease-out);
  }
  @keyframes draw {
    from {
      stroke-dasharray: 0.001 1;
      opacity: 0;
    }
  }
  .arc[data-up],
  .arc[data-hot] {
    stroke: var(--brand);
    filter: drop-shadow(0 0 6px color-mix(in oklab, var(--brand) 45%, transparent));
  }
  /* a hovered row takes the colour from the lift that is up, then gives it back */
  [data-hot] .arc[data-up]:not([data-hot]) {
    stroke: var(--ramp);
    filter: none;
  }
  .arc[data-quiet] {
    opacity: 0.55;
  }
  .done {
    stroke: var(--foreground);
    transition: stroke-dasharray 300ms var(--ease-out);
  }
</style>
