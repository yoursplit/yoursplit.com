<script lang="ts">
  import { cubicOut } from 'svelte/easing';
  import { flip } from 'svelte/animate';
  import { prefersReducedMotion } from 'svelte/motion';
  import { scale } from 'svelte/transition';
  import { toast } from 'svelte-sonner';
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
  import SearchIcon from '@lucide/svelte/icons/search';
  import SplitCard from '#lib/components/split-card.svelte';
  import SplitFeature from '#lib/components/split-feature.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { Input } from '#lib/components/ui/input/index.ts';
  import { browse } from '#lib/splits.remote.ts';

  const FILTERS = [undefined, 3, 4, 5, 6];
  const daysIn = (param: string | null) => FILTERS.find((n) => n && String(n) === param);

  // The URL decides what is shown. Until a new search arrives, the old results stay on screen.
  const search = $derived(page.url.searchParams.get('q') ?? '');
  const days = $derived(daysIn(page.url.searchParams.get('days')));
  const first = $derived(await browse({ search, days }));

  // The controls answer at once and write to the URL; they only follow it when the URL changes
  // some other way (a link, Back), so a slow result never overwrites what is being typed.
  let text = $state(page.url.searchParams.get('q') ?? '');
  let picked = $state(daysIn(page.url.searchParams.get('days')));
  afterNavigate(({ type, to }) => {
    if (type === 'goto' || !to) return;
    text = to.url.searchParams.get('q') ?? '';
    picked = daysIn(to.url.searchParams.get('days'));
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  function show(delay = 0) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (text.trim()) params.set('q', text.trim());
      if (picked) params.set('days', String(picked));
      goto(params.size ? `/browse?${params}` : '/browse', { replace: true, reset: false });
    }, delay);
  }

  let field = $state<HTMLInputElement | null>(null);
  function clear() {
    text = '';
    picked = undefined;
    show();
    field?.focus();
  }

  // Load more appends the next page here; a new first page (another search) starts the list over.
  // `added` is where the last appended page begins, so only its cards arrive one after another.
  let list = $derived({
    splits: first.splits,
    more: first.more,
    page: 0,
    added: first.splits.length,
  });
  let loading = $state(false);

  async function loadMore() {
    const at = list;
    loading = true;
    try {
      const next = await browse({ search, days, page: at.page + 1 });
      if (list !== at) return;
      // a split published since the first page would otherwise show twice
      const seen = new Set(at.splits.map((split) => split.id));
      list = {
        splits: [...at.splits, ...next.splits.filter((split) => !seen.has(split.id))],
        more: next.more,
        page: at.page + 1,
        added: at.splits.length,
      };
    } catch {
      toast.error('Could not load more splits');
    } finally {
      loading = false;
    }
  }

  // With no search and no filter, the most followed split opens the page, larger; the grid has the rest.
  const lead = $derived(!search && !days && list.splits.length ? 1 : 0);
  const feature = $derived(lead ? list.splits[0] : undefined);
  const grid = $derived(list.splits.slice(lead));

  const motion = $derived(!prefersReducedMotion.current);
</script>

<svelte:head>
  <title>Browse splits · YourSplit</title>
  <meta
    name="description"
    content="Weekly workout splits people have built and shared. Find one by name or by days a week."
  />
  <link rel="canonical" href={new URL('/browse', page.url.origin).href} />
</svelte:head>

<main class="mx-auto max-w-316 px-3 pt-1 pb-24 md:px-8 md:pt-3">
  <h1 class="sr-only">Browse splits</h1>

  <form
    role="search"
    action="/browse"
    class="flex flex-col gap-2 pb-3 md:flex-row md:items-center md:justify-between md:gap-3 md:pb-6"
    onsubmit={(event) => {
      event.preventDefault();
      show();
    }}
  >
    <div
      role="radiogroup"
      aria-label="Days a week"
      class="relative grid h-12 shrink-0 auto-cols-fr grid-flow-col rounded-full bg-muted p-1 shadow-well md:h-10"
    >
      <!-- the raised pill slides under the picked option -->
      <span
        class="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] rounded-full bg-raised shadow-raised transition-[translate] duration-300 ease-spring"
        style:translate="{FILTERS.indexOf(picked) * 100}% 0"
      ></span>
      {#each FILTERS as n (n ?? 'all')}
        <label
          class="relative grid cursor-pointer touch-manipulation place-items-center rounded-full px-1 text-sm font-label tracking-[-0.01em] whitespace-nowrap text-muted-foreground transition-colors duration-150 ease-out select-none hover:text-foreground has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring md:px-3.5"
        >
          <input
            type="radio"
            name="days"
            value={n ?? ''}
            checked={picked === n}
            class="sr-only"
            onchange={() => {
              picked = n;
              show();
            }}
          />
          {n ? `${n} days` : 'All'}
        </label>
      {/each}
    </div>

    <div class="flex items-center gap-2 max-md:order-first">
      <label class="relative min-w-0 max-md:flex-1 md:w-52 lg:w-70">
        <SearchIcon
          class="pointer-events-none absolute top-1/2 left-4.5 size-4.5 -translate-y-1/2 stroke-[1.75] text-faint-foreground md:left-3.5 md:size-4"
          aria-hidden="true"
        />
        <Input
          name="q"
          bind:ref={field}
          bind:value={text}
          oninput={() => show(200)}
          placeholder="Search…"
          aria-label="Search splits"
          autocomplete="off"
          enterkeyhint="search"
          spellcheck={false}
          class="h-12 rounded-full pl-12 md:h-10 md:pl-10"
        />
      </label>
      <Button variant="secondary" href="/browse/exercises">Exercises</Button>
    </div>
  </form>

  {#if list.splits.length === 0}
    <div class="grid min-h-[50svh] place-content-center justify-items-center gap-5">
      <p class="text-xl font-semibold tracking-[-0.02em]">Nothing found</p>
      {#if search || days}
        <Button variant="secondary" onclick={clear}>Clear</Button>
      {/if}
    </div>
  {:else}
    <!-- while a grid card is hovered it is the lit thing, so the feature's lit day cools -->
    <div
      class={[
        'group/browse grid gap-2 transition-opacity duration-200 ease-out md:gap-6',
        $effect.pending() && 'opacity-60',
      ]}
    >
      {#if feature}
        <div
          class="grid group-has-[li>a:hover]/browse:[--lit-heat:0]"
          in:scale={{ start: 0.96, duration: motion ? 200 : 0, easing: cubicOut }}
        >
          <SplitFeature split={feature} />
        </div>
      {/if}
      {#if grid.length}
        <ul class="grid gap-2 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {#each grid as split, i (split.id)}
            <!-- new cards scale in; a page brought by Load more arrives 40ms apart, left to right -->
            <li
              class="grid"
              animate:flip={{ duration: motion ? 350 : 0, easing: cubicOut }}
              in:scale={{
                start: 0.96,
                duration: motion ? 200 : 0,
                delay: Math.max(0, i + lead - list.added) * 40,
                easing: cubicOut,
              }}
            >
              <SplitCard {split} owner={split.owner} />
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    {#if list.more}
      <div class="flex justify-center pt-8">
        <Button variant="secondary" onclick={loadMore} disabled={loading}>
          {#if loading}<LoaderCircleIcon class="animate-spin" aria-hidden="true" />{/if}
          More splits
        </Button>
      </div>
    {/if}
  {/if}
</main>
