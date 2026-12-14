<!--
	A split's public page, the one a shared link opens: who made it, its name and the actions, then
	the week card: the selected day named large with its totals beside the week, and its lifts.
-->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import UserCheckIcon from '@lucide/svelte/icons/user-check';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { getMe } from '#lib/account.remote.ts';
	import { followSplit, getSplit } from '#lib/splits.remote.ts';
	import { WEEKDAYS, totalSets, trainingDays } from '#lib/split.ts';
	import Avatar from '#lib/components/avatar.svelte';
	import CopyButton from '#lib/components/copy-button.svelte';
	import Lifts from '#lib/components/lifts.svelte';
	import Roll from '#lib/components/roll.svelte';
	import Week from '#lib/components/week.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const query = $derived(getSplit({ username: params.username, slug: params.slug }));
	const split = $derived(await query);
	const me = $derived(await getMe());
	// Opens on the first training day, so the page is the same for everyone a link is sent to.
	const first = $derived(Math.max(0, split.days.findIndex((d) => d.exercises.length > 0)));
	let day = $derived(first);
	let dir = $state(1);
	let hot = $state<number | null>(null);

	const selected = $derived(split.days[day]);
	const count = $derived(trainingDays(split.days));
	const label = (i: number) => split.days[i].title || (split.days[i].exercises.length ? 'Training' : 'Rest');
	// the card keeps the height of its longest day, so nothing under it moves while you switch
	const most = $derived(Math.max(1, ...split.days.map((d) => d.exercises.length)));
	const next = $derived([1, 2, 3, 4, 5, 6].map((k) => (day + k) % 7).find((i) => split.days[i].exercises.length));

	const url = $derived(`https://yoursplit.com/${split.owner.username}/${split.slug}`);
	const description = $derived(
		count
			? `${count} ${count === 1 ? 'day' : 'days'} a week: ${[...new Set(split.days.filter((d) => d.exercises.length).map((d) => d.title || 'Training'))].join(', ')}.`
			: 'A weekly workout split on YourSplit.'
	);

	const ms = (n: number) => (prefersReducedMotion.current ? 0 : n);

	function select(i: number) {
		dir = i > day ? 1 : -1;
		day = i;
		hot = null;
	}

	// Follow leaves the page as you press it, so keyboard focus moves on to Today
	let focusToday = false;

	async function follow(event: MouseEvent) {
		focusToday = document.activeElement === event.currentTarget;
		try {
			// the override shows "Following" at once; the command refreshes this query in the same request
			await followSplit(split.id).updates(
				query.withOverride((s) => ({ ...s, following: true, followers: s.followers + 1 }))
			);
		} catch {
			toast('Could not follow this split. Try again.');
		}
	}

	/** Today grows into the row from nothing, taking the gap with it, so the row never jumps. */
	function grow(node: HTMLElement) {
		const width = node.offsetWidth;
		return {
			duration: ms(300),
			easing: cubicOut,
			css: (t: number) => `max-width: ${t * width}px; margin-inline-end: ${(t - 1) * 8}px; opacity: ${t}; overflow: hidden`
		};
	}
</script>

<svelte:head>
	<title>{split.name} by @{split.owner.username} · YourSplit</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={url} />
	<meta property="og:title" content="{split.name} by @{split.owner.username}" />
	<meta property="og:description" content={description} />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<main class="isolate mx-auto grid max-w-176 gap-6 px-3 pt-2 pb-10 md:gap-8 md:px-8 md:pt-6 md:pb-16 lg:max-w-256 lg:gap-12 lg:pt-10 lg:pb-24">
	<header class="grid justify-items-start gap-5 px-5 md:px-0 lg:justify-items-center lg:gap-7 lg:text-center">
		<div class="grid justify-items-start gap-4 lg:justify-items-center lg:gap-[18px]">
			<a
				href="/{split.owner.username}"
				class="-mb-1 -ml-1.5 inline-flex h-11 items-center gap-2.5 rounded-full pr-3 pl-1.5 font-label tracking-[-0.01em] text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.97]"
			>
				<Avatar person={split.owner} />
				{split.owner.username}
			</a>
			<h1 class="max-w-[12em] text-[clamp(36px,4vw,56px)] leading-none font-semibold tracking-display">{split.name}</h1>
			<p class="-mt-1 flex items-center gap-2 font-label tracking-[-0.01em] text-muted-foreground">
				{count ? `${count} ${count === 1 ? 'day' : 'days'}` : 'No training days'}
				{#if split.followers > 0}
					<span aria-hidden="true">·</span>
					<span class="inline-flex items-center gap-1.5">
						<UsersIcon class="size-4 stroke-[1.75]" aria-hidden="true" />
						<Roll value={split.followers} />
						<span class="sr-only">{split.followers === 1 ? 'follower' : 'followers'}</span>
					</span>
				{/if}
			</p>
		</div>

		<div class="flex w-full gap-2 md:w-auto">
			{#if split.following}
				<span class="flex max-md:flex-1" in:grow>
					<Button
						href="/today"
						size="lg"
						class="max-md:flex-1"
						{@attach (node: HTMLElement) => {
							if (focusToday) node.focus();
							focusToday = false;
						}}
					>
						Today
					</Button>
				</span>
				<span
					class="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-muted font-label tracking-[-0.01em] text-muted-foreground max-md:w-13 md:px-[22px]"
					in:fly={{ y: 6, duration: ms(200) }}
				>
					<UserCheckIcon class="size-4 stroke-[1.75]" aria-hidden="true" />
					<span class="max-md:sr-only">Following</span>
				</span>
			{:else if me}
				<Button size="lg" class="max-md:flex-1" onclick={follow}>Follow</Button>
			{:else}
				<Button href="/login?next={encodeURIComponent(page.url.pathname)}" size="lg" class="max-md:flex-1">Follow</Button>
			{/if}
			<!-- Share keeps "Copied"'s width on a desktop, so the centred row never re-centres -->
			<CopyButton url={page.url.origin + page.url.pathname} size="lg" class="min-w-30 max-md:hidden" />
			<CopyButton url={page.url.origin + page.url.pathname} size="lg" iconOnly class="w-13 px-0 md:hidden" />
			{#if split.mine}
				<Button href="/{split.owner.username}/{split.slug}/edit" variant="secondary" size="lg" class="max-md:w-13 max-md:px-0">
					<PencilIcon />
					<span class="max-md:sr-only">Edit</span>
				</Button>
			{/if}
		</div>
	</header>

	<section
		aria-label="The week"
		class="relative rounded-card bg-card p-2 shadow-card before:absolute before:-inset-4 before:-z-10 before:rounded-[44px] before:bg-card/60 before:blur-lg md:p-3 dark:before:hidden"
	>
		<div class="grid gap-6 px-3 pt-4 pb-1 md:px-4 md:pt-5 md:pb-2 lg:grid-cols-[minmax(0,208px)_minmax(0,1fr)] lg:gap-x-12 lg:px-3 lg:pt-7 lg:pb-5">
			<div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 lg:grid-cols-1 lg:content-end">
				<p class="leading-[1.3] font-label tracking-[-0.01em] text-muted-foreground">{WEEKDAYS[day]}</p>
				<div class="col-start-1 mt-1 grid lg:mt-0">
					{#key day}
						<h2
							class="col-start-1 row-start-1 text-[28px] leading-[1.05] font-semibold tracking-[-0.045em] lg:text-[40px] lg:tracking-[-0.05em]"
							in:fly={{ x: dir * 24, duration: ms(300) }}
							out:fly={{ x: dir * -24, duration: ms(120) }}
						>
							{label(day)}
						</h2>
					{/key}
				</div>
				<dl
					class={[
						'col-start-2 row-span-2 row-start-1 flex gap-5 self-end lg:col-start-1 lg:row-span-1 lg:row-start-auto lg:mt-5 lg:mb-8 lg:gap-6',
						!selected.exercises.length && '[&_dd]:text-faint-foreground'
					]}
				>
					{#each [{ term: 'lifts', value: selected.exercises.length }, { term: 'sets', value: totalSets(selected) }] as total (total.term)}
						<div class="flex flex-col-reverse items-end gap-1 lg:flex-row-reverse lg:items-baseline lg:justify-end lg:gap-1.5">
							<dt class="text-xs font-label text-muted-foreground lg:text-sm lg:tracking-[-0.01em]">{total.term}</dt>
							<dd class="text-[28px] leading-none font-semibold tracking-[-0.04em] transition-colors duration-180 ease-out lg:text-[40px]">
								<Roll value={total.value} />
							</dd>
						</div>
					{/each}
				</dl>
			</div>
			<Week
				days={split.days}
				bind:selected={() => day, select}
				{hot}
				class="[--bar-w:48px] [--cap:132px] md:[--cap:144px] lg:[--bar-w:60px] lg:[--cap:180px]"
			/>
		</div>

		<div class="grid pt-1" style:min-height="calc(16px + {most} * 52px)">
			{#key day}
				<div class="col-start-1 row-start-1" in:fly={{ x: dir * 12, duration: ms(300), delay: ms(100) }} out:fly={{ x: dir * -8, duration: ms(100) }}>
					{#if selected.exercises.length}
						<Lifts exercises={selected.exercises} bind:hot />
					{:else if next !== undefined}
						<Button variant="quiet" class="ml-0.5 gap-1.5 px-2.5" onclick={() => select(next)}>
							<span>Next: <span class="text-foreground">{label(next)}</span>, {WEEKDAYS[next]}</span>
							<ArrowRightIcon />
						</Button>
					{:else}
						<p class="px-3 py-3.5 text-muted-foreground">No training days yet.</p>
					{/if}
				</div>
			{/key}
		</div>
	</section>
</main>
