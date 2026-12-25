<!--
	The week: one bar per day, Monday first, as tall as the day's sets against the heaviest day's
	(zero baseline), in a grey ramp that deepens with the load. Rest days are a dot on the line. One
	day can be lit in the brand colour.

	With `bind:selected` it is the day switcher: tabs, arrow keys, press-and-drag to scrub, and a
	line that slides under the selected day's letter. Without it, it is a picture.

	Size it with two CSS variables on it or any parent: `--cap`, the tallest bar's height (112px),
	and `--bar-w`, the widest a bar gets (36px; a bar never takes more than 72% of its day).
-->
<script lang="ts">
  import { WEEKDAYS, dayName, heaviest, plural, totalSets, type Day } from '#lib/split.ts';
  import { cn } from '#lib/utils.ts';

  let {
    days,
    selected = $bindable(),
    lit = null,
    letters = false,
    totals = false,
    hot = null,
    class: className,
  }: {
    days: Day[];
    /** Bind a day to switch between days, or null for the full-week overview. */
    selected?: number | null;
    /** Label the bars with their set counts and three-letter weekdays. */
    totals?: boolean;
    /** A picture's lit day (a switcher lights its selected day). */
    lit?: number | null;
    /** A picture's day letters under the line (a switcher always has them). */
    letters?: boolean;
    /** The exercise to highlight within the selected day's bar. */
    hot?: number | null;
    class?: string;
  } = $props();

  let gesture: { id: number; x: number; y: number; dragging: boolean } | undefined;

  const max = $derived(Math.max(1, ...days.map(totalSets)));
  const top = $derived(heaviest(days));
  const switcher = $derived(selected !== undefined);
  const litDay = $derived(switcher ? selected : lit);

  function select(i: number) {
    if (i === selected) return;
    selected = i;
  }

  function scrub(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (gesture?.id !== event.pointerId) return;
    if (!gesture.dragging) {
      const x = Math.abs(event.clientX - gesture.x);
      const y = Math.abs(event.clientY - gesture.y);
      if (x < 10 && y < 10 && event.type !== 'pointerup') return;
      if (y >= 10 && y >= x) {
        gesture = undefined;
        return;
      }
      gesture.dragging = true;
    }
    const box = event.currentTarget.getBoundingClientRect();
    select(Math.max(0, Math.min(6, Math.floor(((event.clientX - box.left) / box.width) * 7))));
  }

  function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
    if (selected === null) return;
    const at = selected ?? 0;
    const next =
      { ArrowLeft: (at + 6) % 7, ArrowRight: (at + 1) % 7, Home: 0, End: 6 }[event.key] ?? null;
    if (next === null) return;
    event.preventDefault();
    select(next);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next].focus();
  }
</script>

{#snippet column(day: Day, i: number)}
  {const sets = $derived(totalSets(day))}
  <!-- tone: the day's share of the heaviest, with half the heaviest as the lightest step -->
  <span
    class="col"
    style:--h={sets / max}
    style:--l={Math.max(0, Math.min(1, (sets / max - 0.5) / 0.5))}
    style:--i={i}
  >
    {#if sets === 0}
      <i class="rest"></i>
    {:else}
      {#if totals}
        <span class="mb-1 shrink-0 text-xs leading-none tabular-nums">{sets}</span>
      {/if}
      <span class="bar" data-cut={(switcher && i === selected && hot !== null) || undefined}>
        {#if switcher && i === selected}
          {#each day.exercises as exercise, k (exercise.id)}
            <i style:flex-grow={exercise.sets} data-hot={k === hot || undefined}></i>
          {/each}
        {/if}
      </span>
    {/if}
  </span>
{/snippet}

{#if switcher}
  <div
    role={selected === null ? 'group' : 'tablist'}
    aria-label="Week"
    tabindex="-1"
    class={cn('relative grid touch-pan-y grid-cols-7 select-none', className)}
    onpointerdown={(event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      // Touch waits for a tap or a horizontal drag. Vertical scrolling cancels the gesture.
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        dragging: event.pointerType === 'mouse',
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      if (gesture.dragging) scrub(event);
    }}
    onpointermove={scrub}
    onpointerup={(event) => {
      scrub(event);
      gesture = undefined;
    }}
    onpointercancel={() => (gesture = undefined)}
    {onkeydown}
  >
    <span class="line" style:top="calc({totals ? '1.5rem' : '0.5rem'} + var(--cap, 112px))"></span>
    {#if !totals}
      <span
        class="pointer-events-none absolute bottom-0.5 left-0 flex w-[calc(100%/7)] justify-center transition-transform duration-300 ease-spring"
        style:transform="translateX({(selected ?? 0) * 100}%)"
      >
        <span class="h-0.5 w-4 rounded-full bg-foreground"></span>
      </span>
    {/if}
    {#each days as day, i (WEEKDAYS[i])}
      {const sets = $derived(totalSets(day))}
      <button
        type="button"
        role={selected === null ? undefined : 'tab'}
        aria-selected={selected === null ? undefined : i === selected}
        aria-label="{WEEKDAYS[i]}, {dayName(day)}{totals ? `, ${sets} ${plural(sets, 'set')}` : ''}"
        tabindex={i === selected || selected === null ? 0 : -1}
        class={[
          'cell @container relative flex cursor-pointer flex-col items-center rounded-2xl pb-0.5 text-xs font-medium transition-colors duration-180 ease-out aria-selected:text-foreground',
          totals
            ? 'pt-6 text-muted-foreground hover:text-foreground aria-selected:font-semibold'
            : 'gap-[13px] pt-2 text-faint-foreground hover:text-muted-foreground',
        ]}
        data-lit={i === selected || undefined}
        onclick={(event) => event.detail === 0 && select(i)}
      >
        {@render column(day, i)}
        <span class="grid h-[27px] place-items-center">{WEEKDAYS[i].slice(0, totals ? 3 : 1)}</span>
      </button>
    {/each}
  </div>
{:else}
  <div class={cn('relative grid grid-cols-7', letters && 'pb-10', className)} aria-hidden="true">
    <span class="line" style:top="var(--cap, 112px)"></span>
    {#each days as day, i (WEEKDAYS[i])}
      <span
        class="cell grow-in @container relative flex flex-col items-center"
        data-lit={i === litDay || undefined}
        data-top={(i === top && totalSets(day) > 0) || undefined}
      >
        {@render column(day, i)}
        {#if letters}
          <span
            class="letter absolute top-[calc(var(--cap,112px)+13px)] grid h-[27px] min-w-8 place-items-center rounded-[14px] px-2.5 text-xs font-medium text-faint-foreground"
          >
            {WEEKDAYS[i][0]}
          </span>
        {/if}
      </span>
    {/each}
  </div>
{/if}

<style>
  /* The colour of a bar is a registered property so a hover or a selection can fade it. */
  @property --bar {
    syntax: '<color>';
    inherits: true;
    initial-value: transparent;
  }

  .line {
    position: absolute;
    inset-inline: 0;
    height: 1px;
    background: var(--border);
  }

  .col {
    --w: min(var(--bar-w, 36px), 72cqw);
    --bar: color-mix(in oklab, var(--ramp-deep) calc(14% + var(--l) * 86%), var(--ramp-light));
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    width: var(--w);
    height: var(--cap, 112px);
    transition: --bar 180ms var(--ease-out);
  }

  /* A solid capsule with a little light on it. The lit day's colour is a layer over it (::before),
	   driven by one inherited number, --heat, so lighting and cooling a day both fade. */
  .bar {
    position: relative;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: max(min(24px, var(--cap, 112px) * 0.3), var(--h) * var(--cap, 112px));
    border-radius: calc(var(--w) * 0.28);
    background: linear-gradient(to bottom, color-mix(in oklab, var(--bar) 82%, white), var(--bar));
    box-shadow: inset 0 1px 0 var(--ramp-highlight);
    transform-origin: 50% 100%;
    filter: drop-shadow(
        0 0 6px
          color-mix(in oklab, var(--brand) calc(var(--heat, 0) * var(--heat-halo)), transparent)
      )
      drop-shadow(
        0 10px 14px color-mix(in oklab, var(--brand) calc(var(--heat, 0) * 24%), transparent)
      );
    transition:
      filter 180ms var(--ease-out),
      height 200ms var(--ease-out);
  }
  .bar::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--heat-fill);
    box-shadow: var(--heat-lip);
    opacity: var(--heat, 0);
    transition: opacity 180ms var(--ease-out);
  }
  /* the light the lit bar pools on the line */
  .col::after {
    content: '';
    position: absolute;
    z-index: -1;
    left: -20%;
    bottom: -9px;
    width: 140%;
    height: 18px;
    background: radial-gradient(
      closest-side,
      color-mix(in oklab, var(--brand) var(--heat-pool), transparent),
      transparent
    );
    filter: blur(4px);
    opacity: var(--heat, 0);
    transition: opacity 180ms var(--ease-out);
    pointer-events: none;
  }
  .col:has(.rest)::after {
    content: none;
  }
  .rest {
    width: 6px;
    height: 6px;
    margin-bottom: 4px;
    border-radius: 50%;
    background: color-mix(in oklab, var(--foreground) 22%, var(--card));
  }

  /* a parent can set --lit-heat: 0 to cool the lit day while something else on the screen is lit */
  .cell[data-lit] {
    --heat: var(--lit-heat, 1);
  }
  [role='tab'][data-lit] .rest {
    background: var(--brand);
  }

  /* Leave the active exercise lit and soften the rest of the day. */
  .bar > i {
    position: relative;
    flex: 0 1 0;
    transition: background-color 150ms var(--ease-out);
  }
  .bar[data-cut] > i:not([data-hot]) {
    background: color-mix(in oklab, var(--card) 48%, transparent);
  }
  .bar[data-cut] > i:first-child {
    border-radius: calc(var(--w) * 0.28) calc(var(--w) * 0.28) 0 0;
  }
  .bar[data-cut] > i:last-child {
    border-radius: 0 0 calc(var(--w) * 0.28) calc(var(--w) * 0.28);
  }

  /* Selecting a day settles its bar; switching is frequent, so no bounce. */
  [role='tab'][data-lit] .bar {
    animation: pick 180ms var(--ease-out);
  }
  @keyframes pick {
    from {
      transform: scale(0.97, 0.95);
    }
  }
  @media (hover: hover) {
    [role='tab']:not([data-lit]):hover .col {
      --bar: color-mix(in oklab, var(--ramp-deep) calc(34% + var(--l) * 66%), var(--ramp-light));
    }
  }

  /* A picture grows in once, a day at a time. */
  .grow-in .bar {
    animation: grow 420ms var(--ease-out) both;
    animation-delay: calc(var(--i) * 50ms);
  }
  @keyframes grow {
    from {
      opacity: 0;
      transform: scaleY(0.2);
    }
  }

  /* A picture's lit letter stands on a raised pill. */
  .letter {
    isolation: isolate;
    transition: color 180ms var(--ease-out);
  }
  .letter::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0;
    border-radius: inherit;
    background: var(--raised);
    box-shadow: var(--elevation-raised);
    opacity: var(--heat, 0);
    transition: opacity 180ms var(--ease-out);
  }
  [data-lit] .letter {
    color: var(--foreground);
  }
</style>
