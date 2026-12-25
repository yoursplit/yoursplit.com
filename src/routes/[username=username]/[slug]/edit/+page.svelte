<script lang="ts">
  import { error } from '@sveltejs/kit';
  import { getSplit } from '#lib/splits.remote.ts';
  import Editor from '#lib/components/editor.svelte';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();

  // Only the owner may edit a split; to anyone else this page does not exist.
  function owned<T extends { mine: boolean }>(split: T) {
    if (!split.mine) error(404, 'Split not found');
    return split;
  }

  const split = $derived(owned(await getSplit({ username: params.username, slug: params.slug })));
</script>

<svelte:head>
  <title>Edit {split.name} · YourSplit</title>
</svelte:head>

<Editor {split} username={params.username} />
