<script lang="ts">
	import { page } from '$app/state';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Avatar from '#lib/components/avatar.svelte';
	import SplitCard from '#lib/components/split-card.svelte';
	import Week from '#lib/components/week.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { emptyWeek } from '#lib/split.ts';
	import { getProfile } from '#lib/splits.remote.ts';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const profile = $derived(await getProfile(params.username));
	const title = $derived(`${profile.name} (@${profile.username})`);
	const description = $derived(
		profile.splits.length
			? `${profile.splits.length} weekly workout ${profile.splits.length === 1 ? 'split' : 'splits'} by ${profile.name}.`
			: `${profile.name} on YourSplit.`
	);
	const url = $derived(new URL(`/${profile.username}`, page.url.origin).href);
</script>

<svelte:head>
	<title>{title} · YourSplit</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="profile" />
	<meta property="og:site_name" content="YourSplit" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="profile:username" content={profile.username} />
	{#if profile.image}<meta property="og:image" content={profile.image} />{/if}
</svelte:head>

<main class="mx-auto max-w-316 px-3 pt-8 pb-24 md:px-8 md:pt-12">
	<header class="grid justify-items-center px-3 text-center">
		<Avatar person={profile} class="size-20 md:size-24 [&_[data-slot=avatar-fallback]]:text-2xl md:[&_[data-slot=avatar-fallback]]:text-[28px]" />
		<h1 class="mt-5 text-[40px] leading-[1.05] font-semibold tracking-[-0.05em] md:text-5xl">{profile.name}</h1>
		<p class="mt-2 text-muted-foreground">@{profile.username}</p>
		{#if profile.mine && profile.splits.length}
			<Button href="/new" size="lg" class="mt-7"><PlusIcon />New split</Button>
		{/if}
	</header>

	{#if profile.splits.length}
		<!-- Browse's grid, but its rows centre under the centred header -->
		<ul class="mt-10 grid gap-2 md:mt-14 md:flex md:flex-wrap md:justify-center md:gap-6">
			{#each profile.splits as split (split.id)}
				<li class="grid md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"><SplitCard {split} owner={profile} byline={false} /></li>
			{/each}
		</ul>
	{:else if profile.mine}
		<!-- an empty week waiting to be filled: the first split is the one thing to do here -->
		<section
			class="mx-auto mt-10 grid max-w-120 justify-items-center rounded-card bg-card px-8 pt-8 pb-8 shadow-card md:mt-14 md:px-12 md:pt-10 md:pb-10"
		>
			<Week days={emptyWeek()} class="w-full [--cap:24px]" />
			<h2 class="mt-8 text-xl font-semibold tracking-[-0.02em]">Your first split</h2>
			<Button href="/new" size="lg" class="mt-5"><PlusIcon />New split</Button>
		</section>
	{:else}
		<p class="mt-14 text-center text-muted-foreground">No splits yet.</p>
	{/if}
</main>
