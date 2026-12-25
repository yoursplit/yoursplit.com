<script lang="ts">
  import CirclePlayIcon from '@lucide/svelte/icons/circle-play';
  import { exerciseName } from '#lib/exercises.ts';
  import ExercisePlayer from '#lib/components/exercise-player.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Dialog from '#lib/components/ui/dialog/index.ts';

  let { name, label = false }: { name: string; label?: boolean } = $props();
  const exercise = $derived(exerciseName(name));
</script>

{#if exercise}
  <Dialog.Root>
    <Dialog.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="quiet"
          size={label ? 'default' : 'icon'}
          aria-label="Show {exercise} demo"
        >
          <CirclePlayIcon data-icon={label ? 'inline-start' : undefined} />
          {#if label}Demo{/if}
        </Button>
      {/snippet}
    </Dialog.Trigger>
    <Dialog.Content class="max-h-[92svh] overflow-y-auto sm:max-w-md" aria-describedby={undefined}>
      <Dialog.Title class="pr-7">{exercise}</Dialog.Title>
      {#key exercise}
        <ExercisePlayer name={exercise} />
      {/key}
    </Dialog.Content>
  </Dialog.Root>
{/if}
