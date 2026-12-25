<!--
	Browse's first split, larger: its name and who made it, its week with the heaviest day lit, and
	that day's first lifts. From lg the three stand side by side on the week's line; narrower they
	stack: the week, the name, the lifts. The whole card is the link.
-->
<script lang="ts">
  import UsersIcon from '@lucide/svelte/icons/users';
  import type { Profile } from '#lib/character.ts';
  import Avatar from '#lib/components/avatar.svelte';
  import Lifts from '#lib/components/lifts.svelte';
  import Week from '#lib/components/week.svelte';
  import { dayName, heaviest, type Day } from '#lib/split.ts';

  let {
    split,
  }: {
    split: { slug: string; name: string; days: Day[]; followers: number; owner: Profile };
  } = $props();

  const top = $derived(heaviest(split.days));
</script>

<a
  href="/{split.owner.username}/{split.slug}"
  class="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-3xl bg-card px-5 pt-6 pb-4.5 shadow-card transition-[translate,scale,box-shadow] duration-200 ease-out hover:shadow-floating motion-safe:hover:-translate-y-1 motion-safe:active:scale-[0.99] md:gap-6 md:rounded-card md:px-7 md:pt-8 md:pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,0.9fr)] lg:items-end lg:gap-x-12 lg:p-12"
>
  <Week
    days={split.days}
    lit={top}
    letters
    class="[--bar-w:44px] [--cap:88px] md:[--cap:120px] lg:col-start-2 lg:row-start-1 lg:[--bar-w:56px] lg:[--cap:232px]"
  />

  <div
    class="grid grid-cols-1 justify-items-start gap-3 wrap-anywhere md:gap-3.5 lg:col-start-1 lg:row-start-1 lg:mb-7.5 lg:gap-5"
  >
    <h2 class="text-2xl leading-[1.1] font-semibold tracking-[-0.045em] lg:max-w-85 lg:text-[32px]">
      {split.name}
    </h2>
    <span class="flex w-full items-center gap-2.5 text-muted-foreground">
      <Avatar person={split.owner} />
      <span class="truncate">@{split.owner.username}</span>
      {#if split.followers > 0}
        <span class="ml-auto inline-flex shrink-0 items-center gap-1 text-xs">
          <UsersIcon class="size-3.5 text-faint-foreground" aria-hidden="true" />
          <span class="font-mono tabular-nums">{split.followers}</span>
          <span class="sr-only">using it</span>
        </span>
      {/if}
    </span>
  </div>

  <!-- a preview: the link already names the split, so readers skip the lifts -->
  <div class="pointer-events-none grid lg:col-start-3 lg:row-start-1 lg:mb-7.5" aria-hidden="true">
    <p class="pb-1 text-xs font-label wrap-anywhere text-muted-foreground max-md:hidden">
      {dayName(split.days[top])}
    </p>
    <Lifts
      preview
      exercises={split.days[top].exercises.slice(0, 4)}
      class="-mx-3 max-md:[&>li:nth-child(4)]:hidden"
    />
  </div>
</a>
