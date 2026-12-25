<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import Rotate3dIcon from '@lucide/svelte/icons/rotate-3d';
  import { getMe } from '#lib/account.remote.ts';
  import { classic, type Character } from '#lib/character.ts';
  import type { Pose } from '#lib/demo/pose.ts';
  import FigureCanvas from './figure-canvas.svelte';
  import Avatar from './avatar.svelte';
  import { Button } from './ui/button/index.ts';

  let { pose, preview }: { pose: Pose; preview?: Character } = $props();
  const me = getMe();
  const character = $derived(preview ?? me.current ?? classic);
  let ready = $state(false);
  let failed = $state(false);
  let angle = $derived(pose === 'rest' ? -0.82 : -0.36);
  let elapsed = $state(0);
  const time = $derived(prefersReducedMotion.current ? (pose === 'celebrate' ? 1 : 0) : elapsed);

  $effect(() => {
    if (!ready || failed || pose === 'preview' || prefersReducedMotion.current) return;
    const start = performance.now();
    const duration = pose === 'rest' ? 4600 : 1200;
    let frame = requestAnimationFrame(function step(now) {
      elapsed = Math.min(1, (now - start) / duration);
      if (elapsed < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<div
  class="relative grid size-full place-items-center"
  style:background={preview ? undefined : 'var(--character-ground)'}
>
  {#if !failed}
    <FigureCanvas
      name={pose}
      {preview}
      {time}
      bind:angle
      onready={() => (ready = true)}
      onfail={() => (failed = true)}
    />
  {/if}
  {#if !ready || failed}
    <Avatar person={character} class="absolute aspect-square h-1/2 w-auto" />
  {:else if preview}
    <Avatar
      person={character}
      class="absolute! top-3 left-3 size-13 shadow-raised ring-2 ring-card"
    />
    <Button
      size="icon-sm"
      variant="secondary"
      class="absolute right-3 bottom-3"
      aria-label="Rotate character"
      onclick={() => (angle += Math.PI / 4)}
    >
      <Rotate3dIcon />
    </Button>
  {/if}
</div>
