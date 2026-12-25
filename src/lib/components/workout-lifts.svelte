<!--
	The live workout's lifts as a list to jump around in: pick a lift to do it next. `lined` (the
	desktop side card) rests rows on hairlines and shows status on the current lift only ("2/4") and
	a small tick on a finished one; otherwise (the phone's sheet) every lift has one dot per set,
	filled in ink once done. Long sets use a count so there is still room for the name.
-->
<script lang="ts">
  import CheckIcon from '@lucide/svelte/icons/check';
  import { target } from '#lib/split.ts';
  import type { Workout } from '#lib/workout.svelte.ts';

  let {
    workout,
    lined = false,
    onpick,
  }: { workout: Workout; lined?: boolean; onpick?: () => void } = $props();

  const most = $derived(Math.max(1, ...workout.exercises.map((exercise) => exercise.sets)));
  const over = $derived(workout.allDone || workout.finished);
</script>

<ul class={['grid grid-cols-[minmax(0,1fr)]', lined && 'hairlines-4']} aria-label="Exercises">
  {#each workout.exercises as exercise, i (exercise.id)}
    {const done = $derived(workout.doneOf(exercise))}
    {const current = $derived(i === workout.current && !over)}
    <li class="relative" data-current={current || undefined}>
      <button
        type="button"
        class={[
          'flex w-full touch-manipulation items-center gap-3.5 rounded-xl px-3.5 text-left transition-colors duration-150 ease-out hover:bg-muted active:bg-muted aria-[current=true]:bg-muted',
          lined ? 'min-h-13' : 'min-h-12',
        ]}
        aria-current={current || undefined}
        onclick={() => {
          workout.pick(i);
          onpick?.();
        }}
      >
        <span
          class={[
            'min-w-0 flex-1 py-2 wrap-anywhere font-label tracking-[-0.01em] transition-colors duration-180 ease-out',
            done === exercise.sets && 'text-faint-foreground',
          ]}
        >
          {exercise.name}
          <span class="ml-1 text-xs text-muted-foreground">{target(exercise)}</span>
        </span>
        {#if lined || most > 8}
          {#if current || (!lined && done < exercise.sets)}
            <span class="font-mono text-xs leading-none tabular-nums">{done}/{exercise.sets}</span>
          {:else if done === exercise.sets}
            <CheckIcon class="size-4 stroke-[2.25]" aria-hidden="true" />
            <span class="sr-only">Done</span>
          {/if}
        {:else}
          <span class="sr-only">{done} of {exercise.sets} sets</span>
          <span
            class="flex shrink-0 justify-end gap-1"
            style:width="{most * 12 - 4}px"
            aria-hidden="true"
          >
            {#each { length: exercise.sets }, k}
              <i class="dot" data-up={current || undefined} data-done={k < done || undefined}></i>
            {/each}
          </span>
        {/if}
      </button>
    </li>
  {/each}
</ul>

<style>
  .dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--foreground) 18%, transparent);
    transition:
      background-color 300ms var(--ease-out),
      box-shadow 300ms var(--ease-out);
  }
  /* filled means done; the lift that is up has an ink outline */
  .dot[data-up] {
    box-shadow: inset 0 0 0 1.5px var(--foreground);
  }
  .dot[data-done] {
    background: var(--foreground);
    box-shadow: none;
  }
</style>
