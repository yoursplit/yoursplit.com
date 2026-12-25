<!--
	A day's exercises and sets as two large rolling numbers, placed in the week card's heading grid (beside
	the day's name on a phone, under it from lg). A rest day keeps their place but shows nothing.
-->
<script lang="ts">
  import Roll from '#lib/components/roll.svelte';
  import { plural, totalSets, type Day } from '#lib/split.ts';

  let { day }: { day: Day } = $props();

  const rest = $derived(day.exercises.length === 0);
  const totals = $derived([
    { word: 'exercise', value: day.exercises.length },
    { word: 'set', value: totalSets(day) },
  ]);
</script>

<dl
  class={[
    'col-start-2 row-start-2 flex gap-4 self-start transition-opacity duration-180 ease-out lg:col-start-1 lg:row-start-auto lg:mt-5 lg:mb-8 lg:gap-6',
    rest && 'opacity-0',
  ]}
  aria-hidden={rest || undefined}
>
  {#each totals as total (total.word)}
    <div
      class="flex flex-col-reverse items-end gap-1 lg:flex-row-reverse lg:items-baseline lg:justify-end lg:gap-1.5"
    >
      <dt class="text-xs font-label text-muted-foreground lg:text-sm lg:tracking-[-0.01em]">
        {plural(total.value, total.word)}
      </dt>
      <dd class="text-[28px] leading-none font-semibold tracking-[-0.04em] lg:text-[40px]">
        <Roll value={total.value} />
      </dd>
    </div>
  {/each}
</dl>
