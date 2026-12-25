<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import PauseIcon from '@lucide/svelte/icons/pause';
  import PlayIcon from '@lucide/svelte/icons/play';
  import Rotate3dIcon from '@lucide/svelte/icons/rotate-3d';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { cycleMs, details, startAngle, startTime } from '#lib/demo/details.ts';
  import FigureCanvas from './figure-canvas.svelte';
  import type { ExerciseName } from '#lib/exercises.ts';

  let {
    name,
    poster,
    active = true,
  }: {
    name: ExerciseName;
    poster?: HTMLCanvasElement;
    active?: boolean;
  } = $props();
  let ready = $state(false);
  let failed = $state(false);
  let playing = $derived((!!poster || ready) && !prefersReducedMotion.current);
  let slow = $state(false);
  let progress = $derived(startTime(name));
  let angle = $derived(startAngle(name));
  const duration = $derived((cycleMs[name] ?? 4000) * (slow ? 2 : 1));

  function animate() {
    let last = performance.now();
    let frame = requestAnimationFrame(function advance(now) {
      progress = (progress + Math.min(100, now - last) / duration) % 1;
      last = now;
      frame = requestAnimationFrame(advance);
    });
    return () => cancelAnimationFrame(frame);
  }

  $effect(() => (active && ready && playing ? animate() : undefined));
</script>

{#if failed}
  <p role="status" class="rounded-xl bg-muted p-4 text-muted-foreground">
    Couldn’t load the 3D demo. Check your connection and WebGL 2 support.
  </p>
{:else}
  <div
    data-demo-stage
    class="relative h-[clamp(12rem,38svh,23rem)] overflow-hidden rounded-xl bg-(--demo-stage)"
  >
    {#if active || ready}
      <FigureCanvas
        {name}
        time={progress}
        bind:angle
        onready={() => (ready = true)}
        onfail={() => {
          playing = false;
          failed = true;
        }}
      />
    {/if}
    {#if poster}
      <canvas
        width={poster.width}
        height={poster.height}
        class={[
          'pointer-events-none absolute inset-0 size-full bg-(--demo-stage) object-contain',
          ready && active ? 'opacity-0' : 'motion-safe:transition-opacity motion-safe:duration-150',
        ]}
        aria-hidden="true"
        {@attach (canvas) => canvas.getContext('2d')?.drawImage(poster, 0, 0)}
      ></canvas>
    {:else if !ready}
      <span role="status" class="absolute inset-0 grid place-items-center text-sm">
        Loading demo…
      </span>
    {/if}
  </div>
  <div class="flex min-w-0 items-center gap-2">
    <Button
      size="icon"
      disabled={!ready && !poster}
      aria-label={playing ? 'Pause' : 'Play'}
      onclick={() => (playing = !playing)}
    >
      {#if playing}<PauseIcon />{:else}<PlayIcon />{/if}
    </Button>
    <input
      type="range"
      aria-label="Rep position"
      class="h-11 min-w-0 flex-1 cursor-pointer accent-primary"
      min="0"
      max="1"
      step="0.001"
      bind:value={progress}
      oninput={() => (playing = false)}
    />
    <Button
      variant="ghost"
      size="icon"
      aria-label="Half speed"
      aria-pressed={slow}
      onclick={() => (slow = !slow)}
    >
      {slow ? '½×' : '1×'}
    </Button>
    <Button
      variant="secondary"
      size="icon"
      aria-label="Rotate view"
      onclick={() => (angle += Math.PI / 4)}
    >
      <Rotate3dIcon />
    </Button>
  </div>
{/if}
<p class="text-sm leading-relaxed text-muted-foreground">{details[name]}</p>
