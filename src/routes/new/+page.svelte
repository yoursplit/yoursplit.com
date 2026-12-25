<script lang="ts">
  import { requireMe } from '#lib/account.remote.ts';
  import Editor from '#lib/components/editor.svelte';

  const me = $derived(await requireMe());
</script>

<svelte:head>
  <title>New split · YourSplit</title>
</svelte:head>

<Editor username={me.username} />
