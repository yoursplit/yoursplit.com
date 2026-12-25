<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { toast } from 'svelte-sonner';
  import { page } from '$app/state';
  import BookmarkIcon from '@lucide/svelte/icons/bookmark';
  import CheckIcon from '@lucide/svelte/icons/check';
  import GitForkIcon from '@lucide/svelte/icons/git-fork';
  import PencilIcon from '@lucide/svelte/icons/pencil';
  import { getMe } from '#lib/account.remote.ts';
  import { followSplit, getSplit, setBookmark } from '#lib/splits.remote.ts';
  import { dayName, plural, trainingDays } from '#lib/split.ts';
  import Avatar from '#lib/components/avatar.svelte';
  import CopyButton from '#lib/components/copy-button.svelte';
  import Routine from '#lib/components/routine.svelte';
  import Roll from '#lib/components/roll.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import type { PageProps } from './$types';

  let { params }: PageProps = $props();

  const query = $derived(getSplit({ username: params.username, slug: params.slug }));
  const split = $derived(await query);
  const me = $derived(await getMe());
  const count = $derived(trainingDays(split.days));

  const url = $derived(`${page.url.origin}/${split.owner.username}/${split.slug}`);
  const login = $derived(`/login?next=${encodeURIComponent(page.url.pathname)}`);
  const fork = $derived(`/${split.owner.username}/${split.slug}/fork`);
  const description = $derived(
    count
      ? `${count} ${plural(count, 'day')} a week: ${[...new Set(split.days.filter((d) => d.exercises.length).map(dayName))].join(', ')}.`
      : 'A weekly workout split on YourSplit.',
  );

  const ms = (n: number) => (prefersReducedMotion.current ? 0 : n);

  // "Use this split" leaves the page as you press it, so keyboard focus moves on to Today
  let focusToday = false;

  async function follow(event: MouseEvent) {
    focusToday = document.activeElement === event.currentTarget;
    try {
      // the override shows "In use" at once; the command refreshes this query in the same request
      await followSplit(split.id).updates(
        query.withOverride((s) => ({ ...s, following: true, followers: s.followers + 1 })),
      );
    } catch {
      toast('Could not switch to this split. Try again.');
    }
  }

  async function bookmark() {
    if (setBookmark.pending) return;
    const saved = !split.saved;
    try {
      await setBookmark({ id: split.id, saved }).updates(
        query.withOverride((s) => ({ ...s, saved })),
      );
      toast(saved ? 'Split saved' : 'Removed from saved splits');
    } catch {
      toast.error(saved ? 'Could not save this split' : 'Could not remove this split');
    }
  }

  /** Today grows into the row from nothing, taking the gap with it, so the row never jumps. */
  function grow(node: HTMLElement) {
    const width = node.offsetWidth;
    return {
      duration: ms(300),
      easing: cubicOut,
      css: (t: number) =>
        `max-width: ${t * width}px; margin-inline-end: ${(t - 1) * 8}px; opacity: ${t}; overflow: hidden`,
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
</svelte:head>

<main
  class="mx-auto grid max-w-3xl grid-cols-1 gap-5 px-3 pt-1 pb-10 md:gap-7 md:px-8 md:pt-8 md:pb-16"
>
  <header class="grid grid-cols-1 gap-4 px-1 md:gap-5">
    <div class="grid grid-cols-1 gap-2 px-1 wrap-anywhere">
      <h1 class="text-[32px] leading-[1.05] font-semibold tracking-display md:text-[44px]">
        {split.name}
      </h1>
      <div class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
        <a
          href="/{split.owner.username}"
          class="-ml-1.5 inline-flex min-h-9 max-w-full items-center gap-2 rounded-full px-1.5 font-label hover:bg-muted hover:text-foreground"
        >
          <Avatar person={split.owner} class="size-7" />
          @{split.owner.username}
        </a>
        <span aria-hidden="true">·</span>
        <span>{count ? `${count} ${plural(count, 'day')}` : 'No training days'}</span>
        {#if split.followers > 0}
          <span aria-hidden="true">·</span>
          <span class="inline-flex items-center gap-1">
            <Roll value={split.followers} />
            {plural(split.followers, 'follower')}
          </span>
        {/if}
        {#if split.forks > 0}
          <span aria-hidden="true">·</span>
          <span class="inline-flex items-center gap-1">
            <Roll value={split.forks} />
            {plural(split.forks, 'fork')}
          </span>
        {/if}
      </div>
      {#if split.original}
        <p class="text-sm text-muted-foreground">
          Forked from
          <a
            href="/{split.original.username}/{split.original.slug}"
            class="text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 ease-out hover:decoration-foreground"
          >
            {split.original.name}
          </a>
          by @{split.original.username}
        </p>
      {/if}
    </div>

    <div class="flex w-full gap-2 md:w-auto">
      {#if split.following}
        <span class="flex max-md:flex-1" in:grow>
          <Button
            href="/today"
            size="lg"
            class="max-md:flex-1 max-sm:px-2"
            {@attach (node: HTMLElement) => {
              if (focusToday) node.focus();
              focusToday = false;
            }}
          >
            Today
          </Button>
        </span>
        <span
          class="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-muted font-label tracking-[-0.01em] text-muted-foreground max-md:w-12 md:px-[22px]"
          in:fly={{ y: 6, duration: ms(200) }}
        >
          <CheckIcon class="size-4 stroke-[1.75]" aria-hidden="true" />
          <span class="max-md:sr-only">In use</span>
        </span>
      {:else if me}
        <Button size="lg" class="max-md:flex-1 max-sm:px-2" onclick={follow}>Use this split</Button>
      {:else}
        <Button href={login} size="lg" class="max-md:flex-1 max-sm:px-2">Use this split</Button>
      {/if}
      <Button
        variant="secondary"
        size="lg"
        class="max-md:w-12 max-md:px-0 md:min-w-30"
        href={me ? undefined : login}
        onclick={me ? bookmark : undefined}
        aria-label="Save split"
        aria-pressed={me ? split.saved : undefined}
        title={split.saved ? 'Remove from saved splits' : 'Save split'}
      >
        <BookmarkIcon
          data-icon="inline-start"
          fill={split.saved ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
        <span class="max-md:sr-only">{split.saved ? 'Saved' : 'Save'}</span>
      </Button>
      <!-- Share keeps "Copied"'s width on a desktop, so the centred row never re-centres -->
      <CopyButton
        url={page.url.origin + page.url.pathname}
        size="lg"
        labelClass="max-md:sr-only"
        class="max-md:w-12 max-md:px-0 md:min-w-30"
      />
      {#if split.mine}
        <Button
          href="/{split.owner.username}/{split.slug}/edit"
          variant="secondary"
          size="lg"
          class="max-md:w-12 max-md:px-0"
        >
          <PencilIcon />
          <span class="max-md:sr-only">Edit</span>
        </Button>
      {:else}
        <Button
          href={me ? fork : `/login?next=${encodeURIComponent(fork)}`}
          variant="secondary"
          size="lg"
          class="max-md:w-12 max-md:px-0"
          title="Make your own version"
        >
          <GitForkIcon data-icon="inline-start" aria-hidden="true" />
          <span class="max-md:sr-only">Fork</span>
        </Button>
      {/if}
    </div>
  </header>

  {#key split.id}
    <Routine days={split.days} />
  {/key}
</main>
