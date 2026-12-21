<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import DumbbellIcon from '@lucide/svelte/icons/dumbbell';
	import { WEEKDAYS, dayName, nextTrainingDay, plural, routineTarget, totalSets, trainingDays, type Day } from '#lib/split.ts';
	import { exerciseName, type ExerciseName } from '#lib/exercises.ts';
	import { getMe } from '#lib/account.remote.ts';
	import { classic } from '#lib/character.ts';
	import { createThumbnails } from './figure-canvas.svelte';
	import Avatar from './avatar.svelte';
	import CharacterPlayer from './character-player.svelte';
	import ExerciseDemo from './exercise-demo.svelte';
	import RoutineDemo from './routine-demo.svelte';
	import Week from './week.svelte';
	import { Button } from './ui/button/index.ts';

	let { days }: { days: Day[] } = $props();
	const demos = ['Corner play', 'Wide play', 'Demo label', 'Expand', 'Circle'];
	const variant = $derived(Number(page.url.searchParams.get('demo')));
	const preview = $derived(demos[variant - 1]);
	const me = getMe();
	const character = $derived(me.current ?? classic);
	let failed = $state(false);
	const thumbnails = $derived(createThumbnails(character, () => (failed = true)));

	// A bookmark or follow refreshes the days. Keep the selection when the first day hasn't changed.
	const first = $derived(Math.max(0, days.findIndex((d) => d.exercises.length)));
	let day = $derived(first);
	let full = $state(false);
	let hot = $state<number | null>(null);
	let card: HTMLElement;
	const selected = $derived(days[day]);
	const next = $derived(nextTrainingDay(days, day));
	const count = $derived(trainingDays(days));
	const sets = $derived(days.reduce((sum, d) => sum + totalSets(d), 0));

	function select(i: number | null) {
		full = i === null;
		if (i !== null) day = i;
		hot = null;
	}

	async function openDay(i: number) {
		select(i);
		await tick();
		card.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true });
		card.scrollIntoView({ block: 'start' });
	}
</script>

{#snippet summary(d: Day)}
	{d.exercises.length} {plural(d.exercises.length, 'exercise')} · {totalSets(d)} {plural(totalSets(d), 'set')}
{/snippet}

{#snippet thumbnail(name: ExerciseName | 'rest' | undefined)}
	<span
		class="relative grid size-[50px] shrink-0 place-items-center overflow-hidden rounded-[14px] md:size-14"
		style:background={name === 'rest' ? 'var(--character-ground)' : 'var(--demo-stage)'}
		aria-hidden="true"
	>
		{#if !name}
			<DumbbellIcon class="size-5 text-(--figure-ink)" />
		{:else if failed}
			<Avatar person={character} />
		{:else}
			<canvas
				width="112"
				height="112"
				class="absolute size-full opacity-0 transition-opacity data-ready:opacity-100"
				{@attach thumbnails.show(name)}
			></canvas>
		{/if}
	</span>
{/snippet}

{#snippet lifts(d: Day)}
	<ul class="hairlines-1">
		{#each d.exercises as exercise, i (exercise.id)}
			{const name = $derived(exerciseName(exercise.name))}
			<li
				class="relative flex min-h-[66px] items-center gap-3 py-2 md:gap-4"
				onpointerenter={(event) => { if (!full && event.pointerType === 'mouse') hot = i; }}
				onpointerleave={() => (hot = null)}
			>
				{#if preview && name}
					<RoutineDemo {name} {variant}>{@render thumbnail(name)}</RoutineDemo>
				{:else}
					{@render thumbnail(name)}
				{/if}
				<div class="min-w-0 flex-1 wrap-anywhere">
					<p class="text-base leading-tight font-[550] tracking-[-0.025em] md:text-lg">{exercise.name}</p>
					<p class="mt-1 text-[13px] leading-tight text-muted-foreground md:text-sm">{routineTarget(exercise)}</p>
				</div>
				{#if !preview}<ExerciseDemo name={exercise.name} />{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#if preview}
	<nav aria-label="Compare demo styles" class="flex flex-wrap items-center justify-between gap-1 px-1 text-sm font-medium">
		<span>{preview}</span>
		<div class="flex rounded-full bg-muted p-1 shadow-well">
			{#each demos as style, i (style)}
				<a
					href="?demo={i + 1}"
					data-sveltekit-reset="false"
					data-sveltekit-replacestate
					aria-label="{i + 1}. {style}"
					aria-current={variant === i + 1 ? 'page' : undefined}
					class="grid size-9 place-items-center rounded-full text-muted-foreground hover:text-foreground aria-[current=page]:bg-raised aria-[current=page]:text-foreground aria-[current=page]:shadow-raised"
				>{i + 1}</a>
			{/each}
		</div>
	</nav>
{/if}

<section bind:this={card} aria-label="The week" class="scroll-mt-20 rounded-card bg-card px-3 pt-4 pb-2 shadow-card md:px-6 md:pt-6 md:pb-4">
	{#if !failed}
		{#key thumbnails}
			<canvas hidden data-accent={character.accent} {@attach thumbnails.mount}></canvas>
		{/key}
	{/if}
	<div class="flex items-center justify-between gap-2 px-1">
		<div class="min-w-0 wrap-anywhere">
			<h2 class="text-[26px] leading-[1.1] font-semibold tracking-[-0.045em] md:text-3xl">
				{full ? 'Full week' : dayName(selected)}
			</h2>
			<p class="mt-1 text-[13px] text-muted-foreground md:text-sm">
				{#if full}
					{count} training {plural(count, 'day')} · {sets} {plural(sets, 'set')}
				{:else if selected.exercises.length}
					{@render summary(selected)}
				{:else}
					{WEEKDAYS[day]}
				{/if}
			</p>
		</div>
		<div class="flex shrink-0 rounded-full bg-muted p-1 shadow-well" role="group" aria-label="Routine view">
			{#each ['Day', 'Week'] as mode (mode)}
				<button
					type="button"
					aria-pressed={full === (mode === 'Week')}
					class="h-8 cursor-pointer rounded-full px-3 text-sm font-label text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground aria-pressed:shadow-raised sm:px-4"
					onclick={() => select(mode === 'Week' ? null : day)}
				>{mode}</button>
			{/each}
		</div>
	</div>
	<Week
		{days}
		totals
		bind:selected={() => full ? null : day, select}
		{hot}
		class="mt-2 mb-1 [--bar-w:25px] [--cap:50px] md:my-4 md:[--bar-w:40px] md:[--cap:88px]"
	/>
	{#if full}
		{#each days as d, i (WEEKDAYS[i])}
			<div class="border-t py-2">
				<button
					type="button"
					class="flex min-h-14 w-full cursor-pointer items-center gap-2 rounded-xl px-1 py-2 text-left wrap-anywhere hover:bg-muted"
					onclick={() => openDay(i)}
				>
					<span class="mr-auto grid min-w-0">
						<span class="text-[13px] text-muted-foreground">{WEEKDAYS[i]}</span>
						<span class="text-lg leading-tight font-semibold tracking-tight">{dayName(d)}</span>
					</span>
					{#if d.exercises.length}
						<span class="text-right text-[13px] text-muted-foreground">{@render summary(d)}</span>
					{:else}
						{#if d.title}<span class="text-sm text-muted-foreground">Rest</span>{/if}
						{@render thumbnail('rest')}
					{/if}
					<ChevronRightIcon class="size-4 shrink-0" aria-hidden="true" />
				</button>
				{#if d.exercises.length}{@render lifts(d)}{/if}
			</div>
		{/each}
	{:else if selected.exercises.length}
		{@render lifts(selected)}
	{:else}
		<div class="grid justify-items-center pb-4">
			<div class="size-36"><CharacterPlayer pose="rest" /></div>
			<p class="text-sm text-muted-foreground">No exercises</p>
			{#if next !== undefined}
				<Button variant="ghost" class="mt-2 h-auto min-h-10 max-w-full whitespace-normal" onclick={() => select(next)}>
					<span class="wrap-anywhere">Next: {dayName(days[next])}, {WEEKDAYS[next]}</span>
					<ChevronRightIcon />
				</Button>
			{/if}
		</div>
	{/if}
</section>
