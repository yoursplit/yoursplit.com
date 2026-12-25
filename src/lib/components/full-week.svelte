<script lang="ts">
  import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
  import { WEEKDAYS, dayName, target, type Day } from '#lib/split.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Dialog from '#lib/components/ui/dialog/index.ts';

  let {
    days,
    selected,
    onselect,
  }: {
    days: Day[];
    selected: number;
    onselect: (index: number) => void;
  } = $props();

  let open = $state(false);
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="ghost" size="sm" class="-mr-3">
        <CalendarDaysIcon data-icon="inline-start" />Full week
      </Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content
    class="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)] gap-0 p-0 sm:max-w-2xl"
    aria-describedby={undefined}
  >
    <Dialog.Header class="border-b px-5 py-4">
      <Dialog.Title>Full week</Dialog.Title>
    </Dialog.Header>
    <ol class="hairlines-3 overflow-y-auto overscroll-contain rounded-b-card px-2 py-2">
      {#each days as day, i (WEEKDAYS[i])}
        <li class="relative" data-current={i === selected || undefined}>
          <button
            type="button"
            aria-current={i === selected ? 'true' : undefined}
            class="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl px-3 py-4 text-left wrap-anywhere transition-colors hover:bg-muted focus-visible:-outline-offset-2 aria-current:bg-muted sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
            onclick={() => {
              open = false;
              onselect(i);
            }}
          >
            <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:flex-col sm:self-start">
              <span class="text-xs font-label text-muted-foreground">{WEEKDAYS[i]}</span>
              <span class="text-lg leading-tight font-semibold tracking-[-0.03em]">
                {dayName(day)}
              </span>
            </span>
            {#if day.exercises.length}
              <span class="col-span-2 grid gap-1.5 sm:col-span-1">
                {#each day.exercises as exercise (exercise.id)}
                  <span class="flex justify-between gap-3">
                    <span>{exercise.name.trim() || 'Untitled exercise'}</span>
                    <span class="shrink-0 font-mono text-xs leading-5 text-muted-foreground">
                      {target(exercise)}
                    </span>
                  </span>
                {/each}
              </span>
            {:else if day.title}
              <span class="text-muted-foreground max-sm:col-span-2">Rest</span>
            {/if}
            <ChevronRightIcon
              class="col-start-2 row-start-1 size-4 text-muted-foreground sm:col-start-3"
              aria-hidden="true"
            />
          </button>
        </li>
      {/each}
    </ol>
  </Dialog.Content>
</Dialog.Root>
