<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import PauseIcon from '@lucide/svelte/icons/pause';
	import PlayIcon from '@lucide/svelte/icons/play';
	import Rotate3dIcon from '@lucide/svelte/icons/rotate-3d';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { cycleMs, details } from '#lib/demo/details.ts';
	import type { createViewer } from '#lib/demo/render.ts';
	import type { ExerciseName } from '#lib/exercises.ts';

	let { name }: { name: ExerciseName } = $props();
	let viewer = $state.raw<ReturnType<typeof createViewer>>();
	let failed = $state(false);
	let playing = $state(false);
	let slow = $state(false);
	// Start on a readable pose even when the viewer has reduced motion enabled.
	let progress = $derived.by(() => {
		if (/Running|Jogging|Sprinting|Treadmill Run|Walking$|Skater Jump|Jump Rope/.test(name)) return 0.38;
		if (name === 'Jumping Jacks') return 0.46;
		if (/Burpee|Bird Dog|High Knees|Butt Kicks|Cycling/.test(name)) return 0.25;
		return 0.16;
	});
	const duration = $derived((cycleMs[name] ?? 4000) * (slow ? 2 : 1));
	let angle = $derived.by(() => {
		if (/Jumping Jacks|Skater Jump|Cable Lateral Raise|Hip Adduction|Hip Abduction|Lateral Lunge|Upright Row|Arnold Press/.test(name)) return -0.29;
		if (/Run|Walking$|Jogging|Sprinting|Cycling|Incline Walk|Rowing Machine|Bird Dog|Burpee|Leg Raise|Back Extension|Kickback/.test(name)) return -1.21;
		if (/Dead Hang|Jump Rope|Russian Twist|Sumo Squat/.test(name)) return -0.52;
		if (name === 'Side Plank') return 1.28;
		if (name === 'Dumbbell Row') return 1.1;
		if (name.includes('Bench Press') || name.startsWith('Incline') || name === 'Skull Crusher') return -1.08;
		if (/Fly|Raise|Curl|Pull-up|Press|Shrug|Carry|Squat/.test(name)) return -0.66;
		return -0.99;
	});
	let start = 0;

	function mount(node: HTMLCanvasElement) {
		let closed = false;
		const lost = () => {
			playing = false;
			failed = true;
		};
		node.addEventListener('webglcontextlost', lost);
		const resize = new ResizeObserver(() => viewer?.draw(progress, angle));
		import('#lib/demo/render.ts')
			.then(({ createViewer }) => {
				if (closed) return;
				viewer = createViewer(node, name);
				resize.observe(node);
				playing = !prefersReducedMotion.current;
			})
			.catch(() => {
				if (!closed) failed = true;
			});
		return () => {
			closed = true;
			node.removeEventListener('webglcontextlost', lost);
			resize.disconnect();
			viewer?.dispose();
			viewer = undefined;
		};
	}

	$effect(() => {
		viewer?.draw(progress, angle);
	});

	function animate() {
		let last = performance.now();
		let frame = requestAnimationFrame(function advance(now) {
			progress = (progress + Math.min(100, now - last) / duration) % 1;
			last = now;
			frame = requestAnimationFrame(advance);
		});
		return () => cancelAnimationFrame(frame);
	}

	$effect(() => playing ? animate() : undefined);
</script>

{#if failed}
	<p role="status" class="rounded-xl bg-muted p-4 text-muted-foreground">Couldn’t load the 3D demo. Check your connection and WebGL 2 support.</p>
{:else}
	<div class="relative">
		<canvas
			{@attach mount}
			class="block h-[clamp(12rem,38svh,23rem)] w-full cursor-grab touch-pan-y rounded-xl bg-(--demo-stage) active:cursor-grabbing"
			aria-label="{name} demonstration. Drag horizontally to rotate."
			onpointerdown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				start = angle - event.clientX / 80;
			}}
			onpointermove={(event) => {
				if (event.currentTarget.hasPointerCapture(event.pointerId)) angle = start + event.clientX / 80;
			}}
		></canvas>
		{#if !viewer}
			<span role="status" class="absolute inset-0 grid place-items-center text-sm">Loading demo…</span>
		{/if}
	</div>
	<div class="flex items-center gap-2">
		<Button size="icon" disabled={!viewer} aria-label={playing ? 'Pause' : 'Play'} onclick={() => (playing = !playing)}>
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
		<Button variant="ghost" size="icon" aria-label="Half speed" aria-pressed={slow} onclick={() => (slow = !slow)}>
			{slow ? '½×' : '1×'}
		</Button>
		<Button variant="secondary" size="icon" aria-label="Rotate view" onclick={() => (angle += Math.PI / 4)}>
			<Rotate3dIcon />
		</Button>
	</div>
{/if}
<p class="text-sm leading-relaxed text-muted-foreground">{details[name]}</p>
