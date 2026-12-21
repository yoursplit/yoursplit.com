<script lang="ts">
	import type { Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import PlayIcon from '@lucide/svelte/icons/play';
	import ExpandIcon from '@lucide/svelte/icons/maximize-2';
	import type { ExerciseName } from '#lib/exercises.ts';
	import * as Dialog from './ui/dialog/index.ts';
	import ExercisePlayer from './exercise-player.svelte';

	let { name, variant, children }: { name: ExerciseName; variant: number; children: Snippet } = $props();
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
		const from = (trigger.firstElementChild ?? trigger).getBoundingClientRect();
		const box = panel.getBoundingClientRect();
		const stage = panel.querySelector('[data-demo-stage]')?.getBoundingClientRect() ?? box;
		const scale = Math.max(from.width / stage.width, from.height / stage.height);
		const x = stage.left - box.left + stage.width / 2;
		const y = stage.top - box.top + stage.height / 2;
		const dx = from.left + from.width / 2 - box.left - x * scale;
		const dy = from.top + from.height / 2 - box.top - y * scale;
		const w = from.width / scale / 2;
		const h = from.height / scale / 2;
		const small = {
			transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
			clipPath: variant === 5
				? `circle(${w}px at ${x}px ${y}px)`
				: `inset(${y - h}px ${box.width - x - w}px ${box.height - y - h}px ${x - w}px round ${14 / scale}px)`
		};
		const large = {
			transform: 'none',
			clipPath: variant === 5
				? `circle(${Math.hypot(box.width, box.height)}px at ${x}px ${y}px)`
				: 'inset(0px 0px 0px 0px round var(--radius-card))'
		};
		const style = getComputedStyle(panel);
		const curve = variant === 5 ? '--ease-spring' : variant === 3 ? '--ease-sheet' : '--ease-out';
		const easing = style.getPropertyValue(curve).trim();
		const duration = opening ? [0, 340, 290, 420, 450, 520][variant] : 240;
		const fill = opening ? 'none' : 'both';
		animations = [panel.animate(opening ? [small, large] : [large, small], {
			duration,
			easing: opening && CSS.supports('animation-timing-function', easing) ? easing : 'ease-in-out',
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
			panel && 'opacity-0',
			variant === 2 && 'bg-(--demo-stage) pr-8',
			variant === 3 && 'overflow-hidden bg-(--demo-stage) pb-4',
			variant === 4 && 'shadow-raised ring-1 ring-border [&>span:first-child]:size-16',
			variant === 5 && 'rounded-full [&>span:first-child]:rounded-full'
		]}
	>
		{@render children()}
		{#if variant === 4}
			<span class="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-lg bg-card text-foreground shadow-raised" aria-hidden="true">
				<ExpandIcon class="size-3" strokeWidth={2.5} />
			</span>
		{:else}
			<span
				aria-hidden="true"
				class={[
					'absolute flex items-center justify-center rounded-full',
					variant === 1 && '-right-0.5 -bottom-0.5 size-5 bg-primary text-primary-foreground ring-2 ring-card',
					variant === 2 && 'right-1.5 size-7 bg-card text-foreground shadow-raised',
					variant === 3 && 'inset-x-0 bottom-0 h-[18px] gap-0.5 rounded-none bg-primary text-[10px] font-semibold text-primary-foreground',
					variant === 5 && 'top-1/2 -right-1.5 size-5 -translate-y-1/2 bg-card text-foreground shadow-raised ring-1 ring-border'
				]}
			>
				<PlayIcon class={variant === 2 ? 'ml-0.5 size-3.5' : 'ml-px size-2.5'} fill="currentColor" />
				{#if variant === 3}Demo{/if}
			</span>
		{/if}
	</Dialog.Trigger>
	<Dialog.Content
		bind:ref={panel}
		aria-describedby={undefined}
		class={[
			'max-h-[92svh] origin-top-left overflow-y-auto p-4 data-open:animate-none data-closed:animate-none sm:max-w-md sm:p-6',
			variant === 2 && '[&>[data-demo-stage]]:order-first [&>[data-demo-stage]]:h-[clamp(12rem,32svh,19rem)] [&>button]:top-6 [&>button]:right-6 [&>button]:bg-card [&>button]:shadow-raised',
			variant === 3 && 'max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]',
			variant === 4 && 'sm:max-w-xl [&>[data-demo-stage]]:h-[clamp(14rem,55svh,34rem)]'
		]}
	>
		<Dialog.Title class="pr-8">{name}</Dialog.Title>
		<ExercisePlayer {name} poster={trigger?.querySelector<HTMLCanvasElement>('canvas[data-ready]')} />
	</Dialog.Content>
</Dialog.Root>
