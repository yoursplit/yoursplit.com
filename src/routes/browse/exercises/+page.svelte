<script lang="ts">
  import CheckIcon from '@lucide/svelte/icons/check';
  import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
  import { suggestions, type ExerciseName } from '#lib/exercises.ts';
  import ExercisePlayer from '#lib/components/exercise-player.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { Input } from '#lib/components/ui/input/index.ts';

  let search = $state('');
  let selected = $state<ExerciseName>('Bodyweight Squat');
  let player: HTMLElement;
  const matches = $derived(suggestions(search));
</script>

<svelte:head>
  <title>Exercises · YourSplit</title>
</svelte:head>

<main class="mx-auto grid max-w-256 gap-4 px-4 pb-12 md:gap-7 md:px-8 md:pt-5">
  <header class="flex items-center gap-3">
    <Button href="/browse" variant="secondary" size="icon" aria-label="Back to splits">
      <ArrowLeftIcon />
    </Button>
    <h1 class="text-[32px] leading-none font-semibold tracking-display md:text-[40px]">
      Exercises
    </h1>
  </header>
  <div class="grid min-w-0 gap-5 md:grid-cols-[2fr_3fr] md:items-start md:gap-8">
    <section
      bind:this={player}
      class="grid min-w-0 scroll-mt-18 gap-3 rounded-card bg-card p-4 shadow-card md:col-start-2 md:row-start-1 md:gap-4 md:p-6"
    >
      <h2 class="text-xl leading-tight font-semibold tracking-[-0.03em]" aria-live="polite">
        {selected}
      </h2>
      {#key selected}
        <ExercisePlayer name={selected} />
      {/key}
    </section>
    <div class="grid min-w-0 gap-3">
      <Input
        type="search"
        placeholder="Find an exercise"
        aria-label="Find an exercise"
        bind:value={search}
      />
      <ul
        class="max-h-[max(16rem,55svh)] overflow-y-auto overscroll-contain p-1"
        aria-label="Exercises"
      >
        {#each matches as name (name)}
          <li>
            <button
              class="flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-3 text-left font-label hover:bg-muted aria-pressed:bg-card aria-pressed:shadow-raised"
              aria-pressed={selected === name}
              onclick={() => {
                selected = name;
                player.scrollIntoView({ block: 'nearest' });
              }}
            >
              {name}
              {#if selected === name}<CheckIcon class="size-4" aria-hidden="true" />{/if}
            </button>
          </li>
        {:else}
          <li class="p-3 text-muted-foreground">No exercises found.</li>
        {/each}
      </ul>
    </div>
  </div>
</main>
