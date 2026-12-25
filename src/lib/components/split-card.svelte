<!--
	A split as a card in a grid: its week, then its name and who made it. On a hover the card lifts
	and its heaviest day lights. On a phone it is a row: the name on the left, a small week on the right.
-->
<script lang="ts">
  import CheckIcon from '@lucide/svelte/icons/check';
  import UsersIcon from '@lucide/svelte/icons/users';
  import type { Profile } from '#lib/character.ts';
  import Avatar from '#lib/components/avatar.svelte';
  import Week from '#lib/components/week.svelte';
  import { plural, trainingDays, type Day } from '#lib/split.ts';

  let {
    split,
    owner,
    byline = true,
    inUse = false,
  }: {
    split: { slug: string; name: string; days: Day[]; followers: number };
    owner: Profile;
    /** Show who made it (a person's own page leaves it out). */
    byline?: boolean;
    inUse?: boolean;
  } = $props();

  const count = $derived(trainingDays(split.days));
</script>

<a
  href="/{owner.username}/{split.slug}"
  class="relative grid min-h-22 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-3xl bg-card px-5 py-3.5 shadow-raised transition-[translate,scale,box-shadow] duration-200 ease-out [--ramp-deep:var(--ramp-quiet-deep)] [--ramp-light:var(--ramp-quiet-light)] hover:shadow-floating motion-safe:hover:-translate-y-1 motion-safe:active:scale-[0.98] md:min-h-0 md:grid-cols-[minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-stretch md:gap-y-5 md:rounded-card md:p-6 md:pb-5 [&:hover_[data-top]]:[--heat:1]"
>
  <Week
    days={split.days}
    class="col-start-2 row-start-1 w-26 [--bar-w:14px] [--cap:48px] min-[380px]:w-35 md:col-start-1 md:w-auto md:[--bar-w:36px] md:[--cap:112px]"
  />
  <span class="col-start-1 row-start-1 flex min-w-0 flex-col gap-1.5 md:row-start-2 md:gap-2.5">
    <span
      class="line-clamp-2 text-sm leading-[1.3] font-semibold tracking-[-0.015em] wrap-anywhere md:min-h-[2lh] xl:line-clamp-1 xl:min-h-0"
    >
      {#if inUse}
        <CheckIcon class="mr-1 inline size-4" aria-hidden="true" /><span class="sr-only">
          In use,
        </span>
      {/if}
      {split.name}
    </span>
    <span class="mt-auto flex items-center gap-2 text-xs leading-none text-muted-foreground">
      {#if byline}
        <Avatar person={owner} class="hidden size-[26px] md:flex" />
        <span class="truncate">@{owner.username}</span>
      {/if}
      <span class={['shrink-0', byline && 'ml-auto']}>
        {count ? `${count} ${plural(count, 'day')}` : 'No training days'}
      </span>
      {#if split.followers > 0}
        <span class="inline-flex shrink-0 items-center gap-1" title="People using it">
          <UsersIcon class="size-3.5 text-faint-foreground" aria-hidden="true" />
          <span class="font-mono tabular-nums">{split.followers}</span>
          <span class="sr-only">using it</span>
        </span>
      {/if}
    </span>
  </span>
</a>
