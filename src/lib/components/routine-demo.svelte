<script lang="ts">
  import type { Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import PlayIcon from '@lucide/svelte/icons/play';
  import type { ExerciseName } from '#lib/exercises.ts';
  import * as Dialog from './ui/dialog/index.ts';
  import ExercisePlayer from './exercise-player.svelte';

  let {
    name,
    poster,
    children,
  }: {
    name: ExerciseName;
    poster: (name: ExerciseName) => HTMLCanvasElement | undefined;
    children: Snippet;
  } = $props();
  let trigger = $state<HTMLButtonElement | null>(null);
  let panel = $state<HTMLDivElement | null>(null);
  let open = $state(false);
  let settled = $state(false);
  let animations: Animation[] = [];

  $effect(() => {
    if (!panel || !trigger || prefersReducedMotion.current) {
      for (const animation of animations) animation.cancel();
      animations = [];
      return;
    }
    const opening = open;
    if (animations[0]?.playState === 'running') {
      for (const animation of animations) animation.reverse();
      return;
    }

    // Both canvases use object-contain. Match the pose itself, including
    // when a wide exercise is limited by the height of the player.
    const from = trigger.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const stage = panel.querySelector('[data-demo-stage]')?.getBoundingClientRect() ?? box;
    const still = poster(name);
    const fit = (box: DOMRect) =>
      Math.min(box.width / (still?.width ?? 1), box.height / (still?.height ?? 1));
    const scale = fit(from) / fit(stage);
    const x = stage.left - box.left + stage.width / 2;
    const y = stage.top - box.top + stage.height / 2;
    const dx = from.left + from.width / 2 - box.left - x * scale;
    const dy = from.top + from.height / 2 - box.top - y * scale;
    const small = `translate(${dx}px, ${dy}px) scale(${scale})`;
    const easing = opening
      ? getComputedStyle(panel).getPropertyValue('--ease-sheet').trim()
      : 'ease-in-out';
    const duration = opening ? 300 : 200;
    // Keep the final frame even if a quick dismissal reverses the entrance.
    const timing = { duration, fill: 'both' } as const;
    animations = [
      panel.animate(
        { transform: opening ? [small, 'none'] : ['none', small] },
        { ...timing, easing },
      ),
    ];
    for (const child of panel.querySelectorAll(
      ':scope > :not([data-body]), [data-body] > :not([data-demo-stage])',
    )) {
      animations.push(
        child.animate(opening ? { opacity: [0, 1, 1] } : { opacity: [1, 0, 0] }, timing),
      );
    }
  });
</script>

<Dialog.Root bind:open onOpenChangeComplete={(value) => (settled = value)}>
  <Dialog.Trigger
    bind:ref={trigger}
    aria-label="Show {name} demo"
    class={[
      'relative grid shrink-0 cursor-pointer place-items-center rounded-[14px] outline-offset-4 transition-transform duration-150 ease-out focus-visible:outline-2 motion-safe:pointer-fine:hover:-translate-y-0.5 motion-safe:active:scale-95',
      panel && 'opacity-0',
    ]}
  >
    {@render children()}
    <span
      aria-hidden="true"
      class="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card"
    >
      <PlayIcon class="ml-px size-2.5" fill="currentColor" />
    </span>
  </Dialog.Trigger>
  <Dialog.Content
    bind:ref={panel}
    aria-describedby={undefined}
    class="origin-top-left bg-transparent p-0 shadow-none sm:max-w-md data-open:animate-none data-closed:animate-none"
  >
    <div class="absolute inset-0 rounded-card bg-popover shadow-overlay"></div>
    <div
      data-body
      class="relative grid max-h-[92svh] gap-4 overflow-y-auto rounded-card p-4 sm:p-6"
    >
      <Dialog.Title class="pr-8">{name}</Dialog.Title>
      <ExercisePlayer {name} active={open && settled} poster={poster(name)} />
    </div>
  </Dialog.Content>
</Dialog.Root>
