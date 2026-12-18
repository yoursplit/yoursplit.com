<script lang="ts">
	import { getMe } from '#lib/account.remote.ts';
	import { classic, type Character } from '#lib/character.ts';
	import type { Pose } from '#lib/demo/pose.ts';
	import type { createViewer } from '#lib/demo/render.ts';
	import type { ExerciseName } from '#lib/exercises.ts';

	let {
		name, time, angle = $bindable(), preview, onready, onfail
	}: {
		name: ExerciseName | Pose;
		time: number;
		angle: number;
		preview?: Character;
		onready: () => void;
		onfail: () => void;
	} = $props();

	const me = getMe();
	const character = $derived(preview ?? me.current ?? classic);
	const interactive = $derived(name !== 'rest' && name !== 'celebrate');
	let viewer = $state.raw<ReturnType<typeof createViewer>>();
	let start = 0;

	function mount(canvas: HTMLCanvasElement) {
		let closed = false;
		const lost = () => onfail();
		canvas.addEventListener('webglcontextlost', lost);
		const resize = new ResizeObserver(() => viewer?.draw(time, angle));
		import('#lib/demo/render.ts').then(({ createViewer }) => {
			if (closed) return;
			viewer = createViewer(canvas, name, character);
			resize.observe(canvas);
			onready();
		}).catch(() => {
			if (!closed) onfail();
		});
		return () => {
			closed = true;
			canvas.removeEventListener('webglcontextlost', lost);
			resize.disconnect();
			viewer?.dispose();
			viewer = undefined;
		};
	}

	$effect(() => {
		viewer?.dress(character);
		viewer?.draw(time, angle);
	});
</script>

<canvas
	{@attach mount}
	data-accent={character.accent}
	aria-hidden={!interactive}
	aria-label={interactive ? (preview ? 'Your character. Drag horizontally to rotate.' : `${name} demonstration. Drag horizontally to rotate.`) : undefined}
	class={['absolute inset-0 size-full', interactive && 'cursor-grab touch-pan-y active:cursor-grabbing']}
	onpointerdown={(event) => {
		if (!interactive) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		start = angle - event.clientX / 80;
	}}
	onpointermove={(event) => {
		if (interactive && event.currentTarget.hasPointerCapture(event.pointerId)) angle = start + event.clientX / 80;
	}}
></canvas>
