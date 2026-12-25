<script lang="ts">
  import { onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { quintOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { goto } from '$app/navigation';
  import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
  import ListChecksIcon from '@lucide/svelte/icons/list-checks';
  import CharacterPlayer from '#lib/components/character-player.svelte';
  import { getToday } from '#lib/splits.remote.ts';
  import { WEEKDAYS, perSet, plural, todayIndex } from '#lib/split.ts';
  import { Workout, clock } from '#lib/workout.svelte.ts';
  import Dial from '#lib/components/dial.svelte';
  import DialNumber from '#lib/components/dial-number.svelte';
  import Tick from '#lib/components/tick.svelte';
  import WorkoutLifts from '#lib/components/workout-lifts.svelte';
  import ExerciseDemo from '#lib/components/exercise-demo.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Sheet from '#lib/components/ui/sheet/index.ts';

  const split = $derived(await getToday());

  // As on Today: the day and the progress live on the device, so the server renders an empty frame
  // and the workout appears once mounted, never in a wrong state.
  let mounted = $state(false);
  const index = $derived(todayIndex());
  const day = $derived(mounted && split ? split.days[index] : null);
  const workout = $derived(
    split && day?.exercises.length ? new Workout(split.id, day.exercises) : null,
  );

  let now = $state(Date.now());
  let wind = $state(false);
  let bump = $state(false);
  let sheet = $state(false);
  let sheetContent = $state<HTMLElement | null>(null);
  let ring = $state<HTMLElement>();
  let lock: WakeLockSentinel | undefined;
  let closed = false;

  onMount(() => {
    mounted = true;
    // nothing to do today (no split, or a rest day): back to Today
    if (!workout) return void goto('/today', { replace: true });
    workout.start();
    keepAwake();
    const timer = setInterval(tick, 250);
    return () => {
      closed = true;
      clearInterval(timer);
      lock?.release();
    };
  });

  /** The screen stays on while a workout is open, where the browser allows it. */
  async function keepAwake() {
    if (closed || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    const sentinel = await navigator.wakeLock.request('screen').catch(() => undefined);
    // the page may have closed while the browser was deciding
    if (closed) sentinel?.release();
    else lock = sentinel;
  }

  function tick() {
    now = Date.now();
    if (!workout || !timer || !('ends' in timer) || now < timer.ends) return;
    const ended = timer.ends;
    const timedSet = !!progress?.timer;
    workout.advance(now);
    // Only cue a deadline that just passed, even after the phone slept.
    if (now - ended >= 2000) return;
    if (timedSet) afterSet(true);
    else {
      navigator.vibrate?.([30, 50, 30]);
      pop(1.05);
    }
  }

  /** The dial settles once: a new set is up, or the workout is over. */
  function pop(from: number) {
    if (prefersReducedMotion.current) return;
    ring?.animate([{ scale: from }, { scale: 1 }], {
      duration: 400,
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    });
  }

  function afterSet(added: boolean) {
    if (!added || !workout) return;
    if (workout.allDone) {
      navigator.vibrate?.([20, 40, 20, 40, 60]);
      pop(0.94);
      return;
    }
    navigator.vibrate?.(8);
    // a new rest winds the ring up quickly, then it drains a second per second
    wind = true;
    setTimeout(() => (wind = false), 420);
  }

  function addRest() {
    workout?.addRest(15);
    bump = true;
    setTimeout(() => (bump = false), 450);
  }

  function skip() {
    workout?.endRest();
    pop(1.05);
  }

  function finish() {
    workout?.finish();
    goto('/today');
  }

  /** Opacity, a little scale, a little rise and blur: how things swap in place on this screen. */
  function morph(_: Element, { y = 0, scale = 1, blur = 0, duration = 200 }) {
    return {
      duration: prefersReducedMotion.current ? 0 : duration,
      easing: quintOut,
      css: (t: number) =>
        `opacity: ${t}; transform: translateY(${(1 - t) * y}px) scale(${scale + (1 - scale) * t}); filter: blur(${(1 - t) * blur}px)`,
    };
  }

  const progress = $derived(workout?.progress);
  const over = $derived(!!workout && (workout.allDone || workout.finished));
  const lift = $derived(workout?.exercises[workout.current]);
  const upNext = $derived(workout && workout.next >= 0 ? workout.exercises[workout.next] : null);
  const mode = $derived(
    over ? 'done' : progress?.rest ? 'rest' : workout?.duration ? 'timed' : 'set',
  );
  const timer = $derived(progress?.timer ?? progress?.rest);
  const left = $derived.by(() => {
    if (!timer) return workout?.duration ?? 0;
    const ms = 'ends' in timer ? timer.ends - now : timer.remaining;
    return Math.max(0, Math.min(timer.total, Math.ceil(ms / 1000)));
  });
  const setLabel = $derived(
    workout && lift ? `Set ${workout.doneOf(lift) + 1} of ${lift.sets}` : '',
  );
  const dialLabel = $derived.by(() => {
    if (mode === 'done') return 'Workout finished';
    if (mode === 'rest') return `Rest, ${clock(left)} left`;
    return mode === 'timed' ? `${setLabel}, ${clock(left)} left` : setLabel;
  });
  const fraction = $derived.by(() => {
    if (!workout) return 0;
    // once over, the ring shows the share of sets done: only a completed workout closes it
    if (mode === 'done') return workout.doneSets / workout.total;
    if (!timer) return 0;
    return wind && mode === 'rest' ? 1 : left / timer.total;
  });
  const seconds = $derived(
    progress ? Math.max(0, (progress.finished ?? now) - progress.started) / 1000 : 0,
  );
  const elapsed = $derived(clock(seconds));
  const title = $derived(day?.title || WEEKDAYS[index]);
  const summary = $derived.by(() => {
    if (!workout) return [];
    const sets = workout.doneSets;
    const lifts = workout.exercises.filter(
      (exercise) => workout.doneOf(exercise) === exercise.sets,
    ).length;
    return [
      { id: 'sets', label: plural(sets, 'set'), value: sets, format: String },
      { id: 'lifts', label: plural(lifts, 'exercise'), value: lifts, format: String },
      { id: 'time', label: 'time', value: Math.floor(seconds), format: clock },
    ];
  });

  /** Counts up from zero once, the finish summary's way. */
  function countUp(to: number, delay: number, format: (value: number) => string) {
    return (node: HTMLElement) => {
      const start = performance.now() + delay;
      let frame = requestAnimationFrame(function step(time) {
        const p = prefersReducedMotion.current ? 1 : Math.min(1, Math.max(0, (time - start) / 600));
        node.textContent = format(Math.round(to * (1 - (1 - p) ** 4)));
        if (p < 1) frame = requestAnimationFrame(step);
      });
      return () => cancelAnimationFrame(frame);
    };
  }
</script>

<svelte:head>
  <title>Workout · YourSplit</title>
</svelte:head>

<svelte:document onvisibilitychange={keepAwake} />

<!-- while the phone's list sheet is open, the workout recedes behind it -->
<main
  class={[
    'mx-auto grid max-w-316 origin-top grid-cols-[minmax(0,1fr)] px-6 transition-[scale,translate] duration-500 ease-sheet lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[420px_400px] lg:content-center lg:justify-center lg:gap-x-30 lg:gap-y-10 lg:px-8 lg:pb-14',
    sheet && 'motion-safe:translate-y-3 motion-safe:scale-95',
  ]}
>
  {#if workout && progress && lift}
    <!-- the stage: on a phone one full-height column, on a desktop its parts sit in main's grid -->
    <div
      class="flex min-h-dvh animate-in flex-col items-center pt-[max(4px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] duration-240 ease-out fade-in-0 slide-in-from-bottom-1.5 md:max-lg:min-h-[calc(100dvh-4rem)] lg:contents"
    >
      <div class="flex h-14 items-center gap-3 self-stretch lg:hidden">
        <!-- the only way out while lifting; the workout keeps running on Today -->
        <Button
          href="/today"
          variant="ghost"
          size="icon"
          class="-ml-3 size-11 text-muted-foreground"
          aria-label="Back to today"
        >
          <ChevronDownIcon class="size-[22px]" />
        </Button>
        <div class="flex flex-1 gap-1.5" aria-hidden="true">
          {#each workout.exercises as exercise (exercise.id)}
            <span
              class={workout.total > 50 ? 'flex' : 'flex gap-0.5'}
              style:flex="{exercise.sets} 1 0"
            >
              {#each { length: exercise.sets }, k}
                <i
                  class="relative h-1 flex-1 overflow-hidden rounded-[2px] bg-foreground/14 after:absolute after:inset-0 after:origin-left after:scale-x-0 after:bg-foreground after:transition-transform after:duration-300 after:ease-out data-done:after:scale-x-100"
                  data-done={k < workout.doneOf(exercise) || undefined}
                ></i>
              {/each}
            </span>
          {/each}
        </div>
        <span class="font-mono text-xs leading-none text-muted-foreground tabular-nums">
          {elapsed}
        </span>
      </div>

      <div class="flex flex-1 flex-col items-center justify-center gap-7 self-stretch lg:contents">
        <div
          class="grid max-w-full grid-cols-1 justify-items-center gap-3.5 text-center lg:col-start-1"
        >
          <div class="flex min-w-0 items-center gap-1">
            <h1
              class="grid min-w-0 text-xl leading-tight font-semibold tracking-[-0.03em] wrap-anywhere lg:text-[32px] lg:leading-[1.1] lg:tracking-[-0.045em]"
            >
              {#key mode === 'done' ? 'done' : lift.id}
                <span
                  class="col-start-1 row-start-1"
                  in:morph={{ y: 6, blur: 2, duration: 150 }}
                  out:morph={{ y: -6, blur: 2, duration: 150 }}
                >
                  {mode === 'done' ? title : lift.name}
                </span>
              {/key}
            </h1>
            {#if mode !== 'done'}<ExerciseDemo name={lift.name} />{/if}
          </div>
          {#if mode !== 'done'}
            {const done = $derived(workout.doneOf(lift))}
            <div
              class="flex flex-wrap items-center justify-center gap-y-5"
              role="group"
              aria-label="Sets of {lift.name}, {perSet(lift)}{lift.unit ? '' : ' reps'} each"
            >
              {#each { length: lift.sets }, k}
                <button
                  type="button"
                  class="relative grid h-6 w-8 touch-manipulation place-items-center after:absolute after:inset-x-0 after:-inset-y-2.5"
                  aria-label="Set {k + 1}"
                  aria-pressed={k < done}
                  onclick={() => afterSet(workout.mark(workout.current, k))}
                >
                  <Tick checked={k < done} />
                </button>
              {/each}
            </div>
          {/if}
        </div>

        <div
          bind:this={ring}
          class="w-[min(100vw-3rem,342px)] lg:col-start-1 lg:w-105"
          role="timer"
          aria-label={dialLabel}
        >
          <!-- on a larger screen the empty track is already the week's light ramp -->
          <Dial
            {fraction}
            fast={wind || !timer}
            class="md:[--track:color-mix(in_oklab,var(--ramp-mid)_40%,transparent)]"
          >
            {#if mode === 'rest'}
              <span class="font-label text-muted-foreground">Rest</span>
            {/if}
            <div
              class={[
                'grid place-items-center *:col-start-1 *:row-start-1',
                mode !== 'done' && 'h-[1em]',
                left >= 6000
                  ? 'text-[min(14vw,60px)] lg:text-7xl'
                  : left >= 600
                    ? 'text-[min(18vw,76px)] lg:text-8xl'
                    : 'text-[min(23vw,96px)] lg:text-[128px]',
              ]}
            >
              {#key mode}
                <span
                  class="grid place-items-center"
                  in:morph={{ scale: 0.9, blur: 6, duration: 250 }}
                  out:morph={{ scale: 0.9, blur: 6, duration: 120 }}
                >
                  {#if mode === 'rest' || mode === 'timed'}
                    <DialNumber value={clock(left)} instant={!bump} />
                  {:else if mode === 'set'}
                    <DialNumber value={workout.doneOf(lift) + 1} unit="of {lift.sets}" />
                  {:else}
                    <span class="block size-[2.2em]">
                      <CharacterPlayer pose="celebrate" />
                    </span>
                  {/if}
                </span>
              {/key}
            </div>
            {#if mode === 'timed'}
              <span class="font-label text-muted-foreground">{setLabel}</span>
            {:else if upNext && mode !== 'done'}
              <!-- what comes next: the target, and the exercise too when the next set is another lift's -->
              <span class="grid max-w-[82%] grid-cols-1 *:col-start-1 *:row-start-1">
                {#key `${mode}-${upNext.id}`}
                  <span
                    class="inline-flex min-h-11 max-w-full min-w-0 items-center gap-1.5 justify-self-center rounded-full bg-muted px-3 py-1 text-center text-xl leading-none font-semibold tracking-[-0.03em]"
                    in:morph={{ y: 6, blur: 2, duration: 150 }}
                    out:morph={{ y: -6, blur: 2, duration: 150 }}
                  >
                    {#if upNext.id !== lift.id}
                      <span class="truncate text-muted-foreground">{upNext.name}</span>
                    {/if}
                    <span class="max-w-full shrink-0 wrap-anywhere">
                      {upNext.unit ? '' : '× '}{perSet(upNext)}
                    </span>
                  </span>
                {/key}
              </span>
            {/if}
          </Dial>
        </div>

        {#if mode === 'done'}
          <dl
            class="flex max-w-full flex-wrap justify-center gap-4 sm:gap-12 lg:col-start-1 lg:justify-self-center"
            in:fly={{ y: 8, duration: prefersReducedMotion.current ? 0 : 300, delay: 150 }}
          >
            {#each summary as stat, i (stat.id)}
              <div class="grid justify-items-center gap-2">
                <dt class="row-start-2 font-mono text-xs leading-none text-muted-foreground">
                  {stat.label}
                </dt>
                <dd
                  class="row-start-1 text-[clamp(32px,3.4vw,40px)] leading-none font-semibold tracking-[-0.05em] tabular-nums"
                  {@attach countUp(stat.value, 200 + i * 80, stat.format)}
                >
                  {stat.format(0)}
                </dd>
              </div>
            {/each}
          </dl>
        {/if}
      </div>

      <div class="flex w-[min(100%,480px)] gap-2 lg:col-start-1 lg:w-105">
        {#if mode !== 'done'}
          <Button
            variant="secondary"
            size="xl"
            class="w-16 shrink-0 px-0 lg:hidden"
            aria-label="All exercises"
            onclick={() => (sheet = true)}
          >
            <ListChecksIcon />
          </Button>
        {/if}
        <div class="grid min-w-0 flex-1 grid-cols-1 *:col-start-1 *:row-start-1">
          {#key mode}
            <div
              class="flex gap-2"
              in:morph={{ scale: 0.96, blur: 4, duration: 200 }}
              out:morph={{ scale: 0.96, blur: 4, duration: 100 }}
            >
              {#if mode === 'set'}
                <Button size="xl" class="flex-1" onclick={() => afterSet(workout.tick())}>
                  Done
                </Button>
              {:else if mode === 'timed'}
                <Button
                  variant="secondary"
                  size="xl"
                  class="flex-1 px-2"
                  onclick={() => afterSet(workout.tick())}
                >
                  Done
                </Button>
                <Button size="xl" class="flex-1 px-2" onclick={() => workout.toggleTimer()}>
                  {!progress.timer ? 'Start' : 'ends' in progress.timer ? 'Pause' : 'Resume'}
                </Button>
              {:else if mode === 'rest'}
                <Button
                  variant="secondary"
                  size="xl"
                  class="w-22 shrink-0 px-0 min-[380px]:w-30"
                  onclick={addRest}
                >
                  +15s
                </Button>
                <Button size="xl" class="flex-1 px-2" onclick={skip}>Skip</Button>
              {:else}
                <Button size="xl" class="flex-1" onclick={finish}>Finish</Button>
              {/if}
            </div>
          {/key}
        </div>
      </div>
    </div>

    <!-- desktop: every lift beside the dial, hanging from its top -->
    <aside
      class="hidden animate-in flex-col self-start rounded-card bg-card px-3 pt-2 pb-3 shadow-card duration-240 ease-out fade-in-0 slide-in-from-bottom-1.5 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:flex"
      aria-label="All exercises"
    >
      <header class="flex items-baseline justify-between gap-3 px-3 pt-3.5 pb-4">
        <h2 class="truncate text-xl leading-tight font-semibold tracking-[-0.03em]">{title}</h2>
        <span class="font-mono text-xs leading-none text-muted-foreground tabular-nums">
          {elapsed}
        </span>
      </header>
      <WorkoutLifts {workout} lined />
      {#if !over}
        <div
          class="relative mt-3 pt-3 before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-border"
        >
          <Button variant="secondary" class="w-full" onclick={() => workout.finish()}>
            Finish early
          </Button>
        </div>
      {/if}
    </aside>

    <Sheet.Root bind:open={sheet}>
      <!-- the sheet itself takes focus, not its first row -->
      <Sheet.Content
        bind:ref={sheetContent}
        side="bottom"
        class="overflow-y-auto overscroll-contain"
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          sheetContent?.focus();
        }}
      >
        <Sheet.Title class="px-0.5 wrap-anywhere">{title}</Sheet.Title>
        <WorkoutLifts {workout} onpick={() => (sheet = false)} />
        <Button
          variant="secondary"
          size="lg"
          class="mt-2"
          onclick={() => {
            sheet = false;
            workout.finish();
          }}
        >
          Finish early
        </Button>
      </Sheet.Content>
    </Sheet.Root>
  {/if}
</main>
