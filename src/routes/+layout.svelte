<script lang="ts">
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import CalendarCheckIcon from '@lucide/svelte/icons/calendar-check';
	import CompassIcon from '@lucide/svelte/icons/compass';
	import PencilLineIcon from '@lucide/svelte/icons/pencil-line';
	import favicon from '#lib/assets/favicon.svg';
	import { getMe } from '#lib/account.remote.ts';
	import AccountMenu from '#lib/components/account-menu.svelte';
	import Logo from '#lib/components/logo.svelte';
	import ThemeToggle from '#lib/components/theme-toggle.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Toaster } from '#lib/components/ui/sonner/index.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const me = $derived(await getMe());
	const path = $derived(page.url.pathname);

	// Someone else's split lights Browse only when it was opened from Browse, not from a shared link.
	let fromBrowse = $state(false);
	afterNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) fromBrowse = from?.url.pathname === '/browse';
	});

	const section = $derived.by(() => {
		if (path === '/today' || path === '/workout') return 'today';
		if (me && (path === '/new' || path === `/${me.username}` || path.startsWith(`/${me.username}/`))) return 'mine';
		if (path === '/browse' || (fromBrowse && page.route.id?.startsWith('/[username=username]'))) return 'browse';
		return null;
	});

	const nav = $derived(
		me
			? [
					{ id: 'today', href: '/today', label: 'Today', icon: CalendarCheckIcon },
					{ id: 'mine', href: `/${me.username}`, label: 'My splits', icon: PencilLineIcon },
					{ id: 'browse', href: '/browse', label: 'Browse', icon: CompassIcon }
				]
			: []
	);

	// The live workout keeps a phone's whole screen: no top bar, no dock.
	const focus = $derived(path === '/workout');
	const dock = $derived(!!me && !focus);

	let scrollY = $state(0);

	// One pill slides between the nav links. It is measured once the page runs; until then the
	// current link carries its own fill, so the server's first paint already shows it.
	let pill = $state<{ x: number; width: number } | null>(null);
	function measurePill(nav: HTMLElement) {
		const measure = () => {
			const link = nav.querySelector<HTMLElement>('[aria-current="page"]');
			pill = link ? { x: link.offsetLeft, width: link.offsetWidth } : null;
		};
		void section;
		measure();
		document.fonts.ready.then(measure);
	}
</script>

<svelte:head>
	<title>YourSplit</title>
	<meta name="description" content="Build your weekly workout split and share it as a link." />
	<link rel="icon" href={favicon} />
</svelte:head>

<svelte:window bind:scrollY />

<ModeWatcher themeColors={{ light: '#fafafa', dark: '#0a0a0a' }} />
<Toaster />

<header
	class={[
		'sticky top-0 z-20 bg-background/80 backdrop-blur-[20px] backdrop-saturate-180',
		'after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:opacity-0 after:transition-opacity after:duration-150',
		scrollY > 8 && 'after:opacity-100',
		focus && 'max-md:hidden'
	]}
>
	<div class="mx-auto flex h-16 max-w-316 items-center gap-1 px-6 md:px-8">
		<a href="/" class="-ml-2 flex h-11 items-center rounded-md px-2 transition-[scale] duration-150 ease-out motion-safe:active:scale-[0.97]">
			<Logo />
		</a>

		{#if me}
			<nav aria-label="Main" class="relative ml-7 hidden gap-0.5 md:flex" {@attach measurePill}>
				{#if pill}
					<span
						class="absolute inset-y-0 left-0 rounded-full bg-accent transition-[translate,width] duration-300 ease-spring"
						style:translate="{pill.x}px 0"
						style:width="{pill.width}px"
					></span>
				{/if}
				{#each nav as item (item.id)}
					<a
						href={item.href}
						aria-current={section === item.id ? 'page' : undefined}
						class={[
							'relative flex h-8 items-center rounded-full px-3 text-sm font-medium tracking-[-0.01em] text-muted-foreground transition-colors duration-180 ease-out hover:text-foreground aria-[current=page]:text-foreground',
							section === item.id && !pill && 'bg-accent'
						]}
					>
						{item.label}
					</a>
				{/each}
			</nav>
		{/if}

		<span class="flex-1"></span>
		<ThemeToggle />
		{#if me}
			<span class="ml-3 flex"><AccountMenu {me} /></span>
		{:else}
			<Button
				href="/browse"
				variant="quiet"
				size="sm"
				class="hidden aria-[current=page]:text-foreground md:inline-flex"
				aria-current={path === '/browse' ? 'page' : undefined}
			>
				Browse
			</Button>
			<Button href="/login" variant="secondary" size="sm">Log in</Button>
		{/if}
	</div>
</header>

<div class={[dock && 'max-md:pb-28']}>
	{@render children()}
</div>

{#if path === '/'}
	<footer class="mx-auto flex max-w-316 items-center justify-between px-6 pt-18 pb-12 md:px-8">
		<Logo />
		<nav aria-label="Footer" class="flex gap-1">
			<Button href="/browse" variant="quiet" size="sm">Browse</Button>
			<Button href="/privacy" variant="quiet" size="sm">Privacy</Button>
			<Button href="/terms" variant="quiet" size="sm">Terms</Button>
		</nav>
	</footer>
{/if}

{#if dock}
	<!-- whatever scrolls under the dock fades out instead of being cut by it -->
	<div class="pointer-events-none fixed inset-x-0 bottom-0 z-29 h-32 bg-linear-to-t from-background from-22% md:hidden"></div>
	<nav
		aria-label="Main"
		class="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 gap-0.5 rounded-full bg-card/80 p-1.5 shadow-floating backdrop-blur-[20px] backdrop-saturate-180 md:hidden"
	>
		{#each nav as item (item.id)}
			<a
				href={item.href}
				aria-current={section === item.id ? 'page' : undefined}
				class="group flex h-11 min-w-13 touch-manipulation items-center justify-center rounded-full px-4 text-sm font-medium tracking-[-0.01em] text-muted-foreground transition-colors duration-180 ease-out aria-[current=page]:bg-foreground/10 aria-[current=page]:text-foreground"
			>
				<item.icon class="size-5 shrink-0 stroke-[1.75]" aria-hidden="true" />
				<!-- the current item grows its label -->
				<span
					class="grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity] duration-300 ease-spring group-aria-[current=page]:grid-cols-[1fr] group-aria-[current=page]:opacity-100"
				>
					<span class="overflow-hidden whitespace-nowrap"><span class="pl-2">{item.label}</span></span>
				</span>
			</a>
		{/each}
	</nav>
{/if}
