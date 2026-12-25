<!-- The editor, filled in with someone else's split. Nothing is stored until Save. -->
<script lang="ts">
  import { requireMe } from '#lib/account.remote.ts';
  import { getSplit } from '#lib/splits.remote.ts';
  import Editor from '#lib/components/editor.svelte';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();

  await requireMe();
  const split = $derived(await getSplit({ username: params.username, slug: params.slug }));
</script>

<svelte:head>
  <title>Fork {split.name} · YourSplit</title>
</svelte:head>

<Editor {split} fork username={params.username} />
