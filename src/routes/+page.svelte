<script module lang="ts">
  // The staged entrance plays when the page loads, not each time you come back to it.
  let played = false;
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { getMe } from '#lib/account.remote.ts';
  import CopyButton from '#lib/components/copy-button.svelte';
  import HeroCard from '#lib/components/landing/hero-card.svelte';
  import HeroPhone from '#lib/components/landing/hero-phone.svelte';
  import RestDial from '#lib/components/landing/rest-dial.svelte';
  import Logo from '#lib/components/logo.svelte';
  import Week from '#lib/components/week.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { WEEKDAYS, heaviest, totalSets, type Day } from '#lib/split.ts';

  const me = $derived(await getMe());

  const intro = !played;
  onMount(() => {
    played = true;
  });
  const enter = intro
    ? 'animate-in fade-in slide-in-from-bottom-3 blur-in-4 duration-500 ease-out fill-mode-both'
    : '';

  // The example split is drawn from here, so the page never depends on the database.
  const day = (title: string, lifts: [name: string, sets: number, reps: string][]): Day => ({
    title,
    exercises: lifts.map(([name, sets, reps]) => ({ id: `${title} ${name}`, name, sets, reps })),
  });
  const demo = {
    name: "Boden's Split",
    // an example address: the page shows and copies it, and never links to it
    path: '/boden/bodens-split',
    rest: "Walk 8-10k steps. That's the whole assignment.",
    days: [
      day('Push A', [
        ['Bench Press', 4, '6'],
        ['Shoulder Press', 3, '8'],
        ['Incline Press', 3, '10'],
        ['Lateral Raise', 4, '12'],
        ['Triceps Extension', 3, '12'],
        ['Cable Fly', 2, '15'],
      ]),
      day('Pull A', [
        ['Pull-up', 4, '6'],
        ['T-Bar Row', 3, '10'],
        ['Lat Pulldown', 3, '12'],
        ['Face Pull', 3, '15'],
        ['Incline Curl', 3, '10'],
        ['Hammer Curl', 2, '12'],
      ]),
      day('Legs A', [
        ['Back Squat', 4, '6'],
        ['Romanian Deadlift', 3, '8'],
        ['Leg Press', 3, '12'],
        ['Leg Curl', 3, '12'],
        ['Calf Raise', 4, '12'],
        ['Hanging Leg Raise', 3, '12'],
      ]),
      day('Push B', [
        ['Overhead Press', 4, '6'],
        ['Incline Bench Press', 3, '8'],
        ['Dip', 3, '10'],
        ['Lateral Raise', 3, '15'],
        ['Skull Crusher', 3, '10'],
        ['Pec Deck', 2, '15'],
      ]),
      day('Pull B', [
        ['Deadlift', 3, '5'],
        ['Pendlay Row', 3, '8'],
        ['Cable Row', 3, '12'],
        ['Reverse Fly', 3, '15'],
        ['EZ-Bar Curl', 3, '10'],
        ['Cable Curl', 2, '15'],
      ]),
      day('Legs B', [
        ['Hack Squat', 4, '10'],
        ['Split Squat', 3, '10'],
        ['Leg Curl', 3, '12'],
        ['Leg Extension', 3, '15'],
        ['Hip Thrust', 3, '10'],
        ['Calf Raise', 4, '15'],
      ]),
      day('', []),
    ],
  };
  const top = heaviest(demo.days);
  const link = $derived(new URL(demo.path, page.url.origin));

  const team = [
    { name: 'Oleg', href: 'https://olegpolin.com/' },
    { name: 'Boden', href: 'https://bodenharris.vercel.app/' },
    { name: 'Luke', href: 'https://github.com/lukesantos34' },
    { name: 'Thomas', href: 'https://tmwalsh.com/' },
  ];

  const description = 'Build your weekly workout split and share it as a link.';

  // a stage rises into place the first time it scrolls into view
  function rise(node: HTMLElement) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        node.dataset.risen = '';
        observer.disconnect();
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }

  const stage =
    'grid grid-cols-[minmax(0,1fr)] gap-7 overflow-hidden rounded-[32px] bg-card px-3 pt-8 pb-3 shadow-card transition-transform duration-500 ease-out not-data-risen:translate-y-6 md:gap-10 md:rounded-[40px] md:p-10';
  const heading =
    'px-3 text-[clamp(32px,3.4vw,40px)] leading-[1.05] font-semibold tracking-[-0.05em] whitespace-nowrap md:px-0';
</script>

<svelte:head>
  <title>YourSplit: build your split, share the link</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="{page.url.origin}/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="{page.url.origin}/" />
  <meta property="og:title" content="Build your split. Share the link." />
  <meta property="og:description" content={description} />
</svelte:head>

<main>
  <section
    class="hero relative isolate mx-auto grid max-w-316 justify-items-center gap-x-14 px-3 pb-18 md:px-8 lg:min-h-[calc(100svh-104px)] lg:grid-cols-[minmax(0,1fr)_564px] lg:items-center lg:pb-0"
  >
    <div
      class="grid min-h-[max(232px,calc(100svh-404px))] w-full content-end justify-items-start gap-8 px-3 pb-10 md:min-h-[calc(100svh-340px)] md:content-center md:justify-items-center md:px-0 md:pt-6 md:pb-8 md:text-center lg:@container lg:min-h-0 lg:justify-items-start lg:gap-10 lg:pt-0 lg:pb-18 lg:text-left"
    >
      <!-- beside the card, the headline shrinks to keep its two lines -->
      <h1
        class={[
          'text-[clamp(48px,5.6vw,80px)] leading-none font-semibold tracking-display lg:text-[clamp(40px,15cqi,80px)]',
          enter,
        ]}
      >
        <span class="block">Build your split.</span>
        <span class="block text-muted-foreground">Share the link.</span>
      </h1>
      <div class={['flex w-full gap-3 md:w-auto', enter, 'delay-80']}>
        <Button
          href={me ? '/new' : '/login?next=/new'}
          size="lg"
          class="h-13 flex-1 md:h-12 md:flex-none"
        >
          Build a split
        </Button>
        <Button href="/browse" variant="secondary" size="lg" class="max-md:hidden">Browse</Button>
      </div>
    </div>

    <div
      class={[
        'relative w-full max-w-128 pt-5 lg:top-[18px] lg:max-w-none lg:pt-[282px]',
        enter,
        'delay-160',
      ]}
    >
      <HeroPhone />
      <HeroCard
        name={demo.name}
        path={demo.path}
        days={demo.days}
        rest={demo.rest}
        autoplay={intro}
      />
    </div>
  </section>

  <div
    class="mx-auto grid max-w-316 gap-3 px-3 md:gap-6 md:px-8 lg:mt-28 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]"
  >
    <section class={[stage, 'grid-rows-[auto_1fr] pb-8 md:pb-10']} {@attach rise}>
      <h2 class={heading}>Follow it at the gym.</h2>
      <div class="mt-14 self-center md:mt-0"><RestDial /></div>
    </section>

    <section class={[stage, 'grid-rows-[auto_1fr]']} {@attach rise}>
      <header class="flex flex-wrap items-baseline-last justify-between gap-x-6 gap-y-5">
        <h2 class={heading}>Share it as a link.</h2>
        <CopyButton url={link.href} label="Copy" size="lg" class="max-md:hidden" />
      </header>
      <!-- the link as it unfurls wherever it is pasted: the split's heaviest day over its week, then the address -->
      <div class="unfurl grid grid-cols-[minmax(0,1fr)] gap-4 self-center">
        <a
          href="/browse"
          aria-label="Browse splits"
          class="grid grid-cols-[minmax(0,1fr)] gap-6 rounded-3xl px-3.5 pt-2 transition-transform duration-150 ease-out active:scale-[0.98] md:px-6 md:pt-0"
        >
          <span class="flex items-end justify-between gap-4">
            <span class="grid gap-1">
              <span class="font-label text-muted-foreground">{WEEKDAYS[top]}</span>
              <span class="text-xl leading-tight font-semibold tracking-[-0.03em]">
                {demo.days[top].title}
              </span>
            </span>
            <span
              class="flex gap-4 text-xs text-muted-foreground [&_b]:mr-0.5 [&_b]:text-xl [&_b]:font-semibold [&_b]:tracking-[-0.03em] [&_b]:text-foreground"
            >
              <span><b>{demo.days[top].exercises.length}</b> lifts</span>
              <span><b>{totalSets(demo.days[top])}</b> sets</span>
            </span>
          </span>
          <Week
            days={demo.days}
            lit={top}
            letters
            class="[--cap:80px] md:max-lg:[--bar-w:48px] md:max-lg:[--cap:112px]"
          />
        </a>
        <span class="flex min-h-5 items-center gap-2 pl-3.5 md:px-6">
          <Logo wordmark={false} class="[&_svg]:size-3.5" />
          <span
            class="min-w-0 overflow-hidden mask-r-from-80% font-mono text-xs whitespace-nowrap text-muted-foreground"
          >
            {link.host}{link.pathname}
          </span>
          <CopyButton
            url={link.href}
            label="Copy"
            labelClass="sr-only"
            variant="ghost"
            size="icon"
            class="ml-auto size-9 shrink-0 md:hidden"
          />
        </span>
      </div>
    </section>
  </div>
</main>

<footer
  class="mx-auto flex max-w-316 flex-wrap items-center justify-between gap-x-6 gap-y-5 px-6 pt-18 pb-12 md:px-8"
>
  <div class="grid gap-2">
    <Logo />
    <p class="text-sm text-muted-foreground">
      Made by
      {#each team as { name, href }, i (href)}
        {i === 0 ? '' : i === team.length - 1 ? ' and ' : ', '}<a
          {href}
          target="_blank"
          rel="noopener"
          class="underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline"
        >
          {name}
        </a>
      {/each}
    </p>
  </div>
  <nav aria-label="Footer" class="-mx-3 flex gap-1">
    <Button href="/browse" variant="quiet" size="sm">Browse</Button>
    <Button
      href="https://github.com/yoursplit/yoursplit.com"
      target="_blank"
      rel="noopener"
      variant="quiet"
      size="sm"
    >
      GitHub
    </Button>
    <Button href="/privacy" variant="quiet" size="sm">Privacy</Button>
    <Button href="/terms" variant="quiet" size="sm">Terms</Button>
  </nav>
</footer>

<style>
  /* On a phone the room above the headline is lit: a soft light from the top and a hairline grid
	   that fades out before the headline. */
  @media (width < 45rem) {
    .hero::before {
      --band: color-mix(in srgb, var(--foreground) 6%, transparent);
      --band-v: color-mix(in srgb, var(--foreground) 3%, transparent);
      content: '';
      position: absolute;
      z-index: -1;
      inset-inline: 0;
      top: -64px;
      height: 384px;
      background:
        radial-gradient(ellipse 90% 60% at 50% 0%, var(--band), transparent),
        linear-gradient(var(--band), var(--band)) 50% 256px / 100% 1px no-repeat,
        linear-gradient(var(--band-v), var(--band-v)) 25% 0 / 1px 100% no-repeat,
        linear-gradient(var(--band-v), var(--band-v)) 75% 0 / 1px 100% no-repeat;
      mask-image: linear-gradient(to bottom, #000 40%, transparent);
      pointer-events: none;
    }
    :global(.dark) .hero::before {
      --band-v: var(--band);
    }
  }

  /* Here the heaviest day is only pointed at, not lit: deep grey, no light, its letter on the pill. */
  .unfurl :global(.cell[data-lit]) {
    --heat: 0;
  }
  .unfurl :global([data-lit] .col) {
    --bar: var(--ramp-deep);
  }
  .unfurl :global([data-lit] .letter::before) {
    opacity: 1;
  }
</style>
