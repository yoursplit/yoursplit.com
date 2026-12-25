<!--
	One day's lifts: the name on the left edge, its target on the right. Rows rest on hairlines
	inset to the text, which give way beside the row under the pointer and beside the current row
	(the lift that is up), which stands on a filled pill.
-->
<script lang="ts">
  import { target, type Exercise } from '#lib/split.ts';
  import { cn } from '#lib/utils.ts';
  import ExerciseDemo from '#lib/components/exercise-demo.svelte';

  let {
    exercises,
    current = null,
    hot = $bindable(null),
    large = false,
    preview = false,
    class: className,
  }: {
    exercises: Exercise[];
    /** The lift that is up. */
    current?: number | null;
    /** The row under the pointer, so a drawing beside the list can answer (Week's `hot`). */
    hot?: number | null;
    /** Today's list: 56px rows, and from lg 20px names and 15px targets. */
    large?: boolean;
    /** Browse's linked card is a single target. */
    preview?: boolean;
    class?: string;
  } = $props();
</script>

<ul
  class={cn(
    'grid grid-cols-[minmax(0,1fr)]',
    large ? 'hairlines-5 md:hairlines-4' : 'hairlines-3',
    className,
  )}
  onpointerleave={() => (hot = null)}
>
  {#each exercises as exercise, i (exercise.id)}
    <li
      class={[
        'relative flex items-center gap-2 rounded-lg md:gap-4 transition-colors duration-150 ease-out hover:bg-muted',
        large ? 'min-h-12 px-5 md:px-4 lg:min-h-14' : 'min-h-13 px-3',
        i === current && 'bg-muted',
      ]}
      data-current={i === current || undefined}
      onpointerenter={(event) => event.pointerType === 'mouse' && (hot = i)}
    >
      <span
        class={[
          'min-w-0 flex-1 font-label tracking-[-0.01em]',
          preview ? 'truncate' : 'py-1.5 wrap-anywhere',
          large && 'lg:text-xl lg:tracking-[-0.02em]',
        ]}
      >
        {exercise.name}
      </span>
      {#if !preview}
        <ExerciseDemo name={exercise.name} />
      {/if}
      <span
        class={[
          'shrink-0 font-mono text-xs leading-none tabular-nums',
          i === current ? 'text-foreground' : 'text-muted-foreground',
          large && 'lg:text-sm',
        ]}
      >
        {target(exercise)}
      </span>
    </li>
  {/each}
</ul>
