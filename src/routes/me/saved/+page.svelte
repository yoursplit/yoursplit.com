<script lang="ts">
  import BookmarkIcon from '@lucide/svelte/icons/bookmark';
  import { requireMe } from '#lib/account.remote.ts';
  import SplitCard from '#lib/components/split-card.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Empty from '#lib/components/ui/empty/index.ts';
  import { getSavedSplits } from '#lib/splits.remote.ts';

  await requireMe();
  const splits = $derived(await getSavedSplits());
</script>

<svelte:head>
  <title>Saved splits · YourSplit</title>
</svelte:head>

<main class="mx-auto max-w-316 px-3 pt-8 pb-24 md:px-8 md:pt-12">
  <h1 class="text-center text-[40px] leading-none font-semibold tracking-display md:text-5xl">
    Saved splits
  </h1>
  {#if splits.length}
    <ul class="mt-10 grid gap-2 md:mt-14 md:flex md:flex-wrap md:justify-center md:gap-6">
      {#each splits as split (split.id)}
        <li class="grid md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]">
          <SplitCard {split} owner={split.owner} inUse={!!split.following} />
        </li>
      {/each}
    </ul>
  {:else}
    <Empty.Root
      class="mx-auto mt-10 max-w-120 gap-6 rounded-card bg-card py-10 shadow-card md:mt-14"
    >
      <Empty.Header>
        <Empty.Media><BookmarkIcon class="size-8 stroke-[1.5]" aria-hidden="true" /></Empty.Media>
        <Empty.Title>No saved splits yet</Empty.Title>
        <Empty.Description>
          Tap Save on a split to keep it here. Only you can see this list.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button href="/browse" size="lg">Browse splits</Button>
      </Empty.Content>
    </Empty.Root>
  {/if}
</main>
