<script lang="ts">
  import { page } from '$app/state';
  import { Button } from '#lib/components/ui/button/index.ts';
</script>

<svelte:head>
  <title>{page.status} · YourSplit</title>
</svelte:head>

<main
  class="grid min-h-[calc(100svh-16rem)] place-content-center justify-items-center gap-6 px-6 text-center"
>
  <p class="font-mono text-xs text-muted-foreground">{page.status}</p>
  <h1 class="text-[clamp(2rem,3.4vw,2.5rem)] leading-[1.05] font-semibold tracking-[-0.05em]">
    {page.status === 404 ? 'Nothing here' : 'Something broke'}
  </h1>
  <Button href="/" size="lg">Go home</Button>
</main>
