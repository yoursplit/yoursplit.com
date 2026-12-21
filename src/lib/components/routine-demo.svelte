<script lang="ts">
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import PlayIcon from '@lucide/svelte/icons/play';
	import type { ExerciseName } from '#lib/exercises.ts';
	import * as Dialog from './ui/dialog/index.ts';
	import ExercisePlayer from './exercise-player.svelte';

	let { name, children }: { name: ExerciseName; children: Snippet } = $props();
	let trigger = $state<HTMLButtonElement | null>(null);
	let panel = $state<HTMLDivElement | null>(null);
	let open = $state(false);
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

		// Align the player's center with the tapped pose. Reveal the surrounding
		// controls by widening the crop as the entire panel moves into place.
		const from = trigger.getBoundingClientRect();
		const box = panel.getBoundingClientRect();
		const stage = panel.querySelector('[data-demo-stage]')?.getBoundingClientRect() ?? box;
		const scale = from.width / Math.min(stage.width, stage.height);
		const x = stage.left - box.left + stage.width / 2;
		const y = stage.top - box.top + stage.height / 2;
		const dx = from.left + from.width / 2 - box.left - x * scale;
		const dy = from.top + from.height / 2 - box.top - y * scale;
		const half = from.width / scale / 2;
		const small = {
			transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
			clipPath: `inset(${y - half}px ${box.width - x - half}px ${box.height - y - half}px ${x - half}px round ${14 / scale}px)`
		};
		const large = {
			transform: 'none',
			clipPath: 'inset(0px 0px 0px 0px round var(--radius-card))'
		};
		const easing = getComputedStyle(panel).getPropertyValue('--ease-out').trim();
		const duration = opening ? 340 : 240;
		const fill = opening ? 'none' : 'both';
		animations = [panel.animate(opening ? [small, large] : [large, small], {
			duration,
			easing: opening ? easing : 'ease-in-out',
			fill
		})];
		// Keep text out of the moving crop until there's room for it.
		for (const child of panel.querySelectorAll(':scope > :not([data-demo-stage])')) {
			animations.push(child.animate(
				opening ? { opacity: [0, 0, 1, 1] } : { opacity: [1, 0, 0, 0] },
				{ duration, fill }
			));
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger
		bind:ref={trigger}
		aria-label="Show {name} demo"
		class={[
			'relative grid shrink-0 cursor-pointer place-items-center rounded-[14px] outline-offset-4 transition-transform focus-visible:outline-2 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95',
			panel && 'opacity-0'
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
		class="max-h-[92svh] origin-top-left overflow-y-auto p-4 data-open:animate-none data-closed:animate-none sm:max-w-md sm:p-6"
	>
		<Dialog.Title class="pr-8">{name}</Dialog.Title>
		<ExercisePlayer {name} poster={trigger?.querySelector<HTMLCanvasElement>('canvas[data-ready]')} />
	</Dialog.Content>
</Dialog.Root>
