<script lang="ts">
  import { onMount } from 'svelte';
  import { draw } from 'svelte/transition';
  import { prefersReducedMotion } from 'svelte/motion';
  import PlusIcon from '@lucide/svelte/icons/plus';
  import CharacterPlayer from '#lib/components/character-player.svelte';
  import { getToday } from '#lib/splits.remote.ts';
  import { WEEKDAYS, dayName, nextTrainingDay, plural, todayIndex } from '#lib/split.ts';
  import { Workout, clock } from '#lib/workout.svelte.ts';
  import DialNumber from '#lib/components/dial-number.svelte';
  import Lifts from '#lib/components/lifts.svelte';
  import PlanDial from '#lib/components/plan-dial.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';

  const split = $derived(await getToday());

  // The day comes from this device's clock and the progress from its storage, and the server knows
  // neither: it renders the frame and the page fills it in once mounted, so no wrong day can flash.
  let mounted = $state(false);
  onMount(() => {
    mounted = true;
  });

  const index = $derived(todayIndex());
  const day = $derived(mounted && split ? split.days[index] : null);
  // only a training day has a workout to read from storage
  const workout = $derived(
    split && day?.exercises.length ? new Workout(split.id, day.exercises) : null,
  );
  const href = $derived(split ? `/${split.owner.username}/${split.slug}` : '');
  const next = $derived(split ? nextTrainingDay(split.days, index) : undefined);

  let hot = $state<number | null>(null);
  let now = $state(Date.now());

  function tick() {
    now = Date.now();
    const timer = setInterval(() => {
      now = Date.now();
      workout?.advance(now);
    }, 1000);
    return () => clearInterval(timer);
  }

  const center =
    'h-13 min-w-32 translate-y-2 text-xl font-semibold tracking-[-0.03em] dark:font-semibold md:h-14 md:min-w-39 md:translate-y-4';
</script>

<svelte:head>
  <title>Today · YourSplit</title>
</svelte:head>

{#snippet head(title: string, centred = false)}
  <header
    class={[
      'grid grid-cols-1 justify-items-center gap-1.5 px-5 text-center md:gap-2.5 md:px-0',
      !centred &&
        'lg:col-start-2 lg:row-start-1 lg:justify-items-start lg:self-start lg:px-4 lg:text-left',
    ]}
  >
    <h1 class="text-5xl leading-none font-semibold tracking-display wrap-anywhere">{title}</h1>
    {#if split}
      <p class="max-w-full truncate font-label tracking-[-0.01em] text-muted-foreground">
        {WEEKDAYS[index]} ·
        <a {href} class="rounded-sm transition-colors duration-150 ease-out hover:text-foreground">
          {split.name}
        </a>
      </p>
    {/if}
  </header>
{/snippet}

{#snippet doneTick()}
  <svg
    class="size-[1.1em]"
    viewBox="0 0 96 96"
    fill="none"
    stroke="currentColor"
    stroke-width="7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path
      d="M22 50l18 18 34-40"
      in:draw|global={{ duration: prefersReducedMotion.current ? 0 : 300, delay: 100 }}
    />
  </svg>
{/snippet}

<main
  class={[
    'mx-auto grid max-w-316 grid-cols-[minmax(0,1fr)] content-start justify-center gap-y-6 px-3 pt-3',
    'md:grid-cols-[minmax(0,520px)] md:gap-y-8 md:px-8 md:pt-6 md:pb-16',
    'lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[520px_minmax(0,380px)] lg:grid-rows-[auto_auto] lg:content-center lg:gap-x-22 lg:gap-y-12 lg:pt-0 lg:pb-10',
  ]}
>
  {#if !split}
    <!-- nothing followed yet: the empty dial invites a first split -->
    <div class="grid justify-items-center gap-6 md:gap-8 lg:col-span-2">
      <h1 class="text-center text-5xl leading-none font-semibold tracking-display">No split yet</h1>
      <PlanDial exercises={[]}>
        <Button href="/new" size="lg" class={center}><PlusIcon />New split</Button>
        <Button href="/browse" variant="quiet" class="translate-y-2 md:translate-y-4">
          Browse
        </Button>
      </PlanDial>
    </div>
  {:else if workout && day}
    {const progress = $derived(workout.progress)}
    {const up = $derived(progress?.finished ? null : workout.current)}
    <!-- on a desktop a grid of its own on main's columns: the dial sets its height, and a short list follows the heading -->
    <div
      class="contents *:animate-in *:duration-240 *:ease-out *:fade-in-0 *:slide-in-from-bottom-1.5 lg:col-span-2 lg:row-span-2 lg:grid lg:grid-cols-subgrid lg:grid-rows-[auto_1fr] lg:gap-y-12"
    >
      {@render head(day.title || WEEKDAYS[index])}
      <div class="grid place-items-center lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <PlanDial
          exercises={day.exercises}
          done={(exercise) => workout.doneOf(exercise)}
          {up}
          {hot}
        >
          <span class="mt-1 text-7xl md:mt-2 md:text-8xl lg:text-[112px]">
            {#if progress?.finished}
              {@render doneTick()}
            {:else if progress}
              <span {@attach tick}>
                <DialNumber value={clock(Math.max(0, now - progress.started) / 1000)} instant />
              </span>
            {:else}
              <DialNumber
                value={day.exercises.length}
                unit={plural(day.exercises.length, 'exercise')}
              />
            {/if}
          </span>
          {#if progress?.finished}
            <Button {href} variant="secondary" size="lg" class={center}>View split</Button>
          {:else}
            <Button href="/workout" size="lg" class={center}>
              {progress ? 'Resume' : 'Start'}
            </Button>
          {/if}
        </PlanDial>
      </div>
      <Lifts
        exercises={day.exercises}
        current={up}
        bind:hot
        large
        class="lg:col-start-2 lg:row-start-2 lg:self-start"
      />
    </div>
  {:else if day}
    <!-- a rest day: the empty dial, and what comes next -->
    <div
      class="grid animate-in justify-items-center gap-6 duration-240 ease-out fade-in-0 slide-in-from-bottom-1.5 md:gap-8 lg:col-span-2"
    >
      {@render head('Rest', true)}
      <PlanDial exercises={[]}>
        <div class="h-[48%] w-[84%] shrink-0">
          <CharacterPlayer pose="rest" />
        </div>
        {#if next !== undefined}
          <p
            class="max-w-full truncate text-sm font-label tracking-[-0.01em] text-muted-foreground md:text-base"
          >
            Next: {dayName(split.days[next])}, {WEEKDAYS[next]}
          </p>
        {/if}
        <Button {href} variant="secondary" size="lg" class={center}>View split</Button>
      </PlanDial>
    </div>
  {/if}
</main>
