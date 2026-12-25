<script lang="ts">
  import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
  import type { Exercise } from '#lib/split.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';

  let {
    exercise = $bindable(),
    invalid,
    describedBy,
    onenter,
  }: {
    exercise: Exercise;
    invalid: boolean;
    describedBy?: string;
    onenter: (event: KeyboardEvent) => void;
  } = $props();

  const units = [
    { unit: 'reps', label: 'Reps' },
    { unit: 'sec', label: 'Seconds' },
    { unit: 'min', label: 'Minutes' },
    { unit: 'm', label: 'Meters' },
    { unit: 'km', label: 'Kilometers' },
    { unit: 'mi', label: 'Miles' },
  ] as const;
  const unit = $derived(exercise.unit ?? 'reps');
  const timed = $derived(unit === 'sec' || unit === 'min');
  const field = $derived({
    id: `target-${exercise.id}`,
    autocomplete: 'off',
    enterkeyhint: 'next',
    'aria-label': units.find((option) => option.unit === unit)?.label,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
    onkeydown: onenter,
  } as const);

  // Keep a range or AMRAP if the user switches back while editing this row.
  let lastReps: string | undefined;
  function change(next: (typeof units)[number]['unit']) {
    if (unit === next) return;
    const { id, name, sets } = exercise;
    if (next === 'reps') {
      if (exercise.unit)
        exercise = { id, name, sets, reps: lastReps ?? String(exercise.amount ?? '') };
    } else {
      const defaults = { sec: 30, min: 20, m: 400, km: 5, mi: 1 };
      if (!exercise.unit) lastReps = exercise.reps;
      const amount = exercise.unit ? exercise.amount : Number(exercise.reps) || defaults[next];
      exercise = { id, name, sets, unit: next, amount };
    }
  }
</script>

<div
  class="flex h-14 items-center gap-1 rounded-[18px] bg-muted pr-2 pl-4 font-label shadow-well transition-[background-color,box-shadow] duration-150 ease-out focus-within:bg-card focus-within:shadow-[0_0_0_1px_var(--input),0_0_0_4px_var(--accent)] has-aria-invalid:shadow-[0_0_0_1px_var(--destructive)]"
>
  {#if exercise.unit}
    <input
      {...field}
      type="number"
      inputmode={timed ? 'numeric' : 'decimal'}
      min={timed ? 1 : 0.001}
      max={timed ? 9999 : 999999}
      step={timed ? 1 : 0.001}
      bind:value={exercise.amount}
    />
  {:else}
    <input
      {...field}
      bind:value={exercise.reps}
      maxlength="12"
      placeholder="8-12"
      autocapitalize="off"
      spellcheck="false"
    />
  {/if}
  <DropdownMenu.Root>
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant="secondary" class="gap-1 px-3" aria-label="Target unit, {unit}">
          {unit}<ChevronDownIcon data-icon="inline-end" />
        </Button>
      {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="end">
      <DropdownMenu.RadioGroup value={unit} aria-label="Target unit">
        {#each units as option (option.unit)}
          {#if option.unit === 'sec' || option.unit === 'm'}
            <DropdownMenu.Separator />
          {/if}
          <DropdownMenu.RadioItem
            value={option.unit}
            closeOnSelect
            onSelect={() => change(option.unit)}
          >
            {option.label}
          </DropdownMenu.RadioItem>
        {/each}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  </DropdownMenu.Root>
</div>

<style>
  input {
    min-width: 0;
    flex: 1;
    height: 100%;
    text-align: center;
    scroll-margin-block: 7rem;
    outline: none;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    appearance: none;
  }
</style>
