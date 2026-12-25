<script lang="ts">
  import { dev } from '$app/env';
  import { page } from '$app/state';
  import { fade } from 'svelte/transition';
  import { prefersReducedMotion } from 'svelte/motion';
  import LoaderIcon from '@lucide/svelte/icons/loader-circle';
  import { loginTarget } from '#lib/account.remote.ts';
  import { authClient } from '#lib/auth-client.ts';
  import Logo from '#lib/components/logo.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';

  const next = $derived(await loginTarget(page.url.searchParams.get('next') ?? ''));

  let pending = $state(false);
  // Google sends a failed sign-in back here with `?error=`.
  let failed = $derived(page.url.searchParams.has('error'));

  async function signIn() {
    pending = true;
    failed = false;
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: next,
      errorCallbackURL: `/login?next=${encodeURIComponent(next)}`,
    });
    // On success the browser is already on its way to Google.
    if (error) {
      pending = false;
      failed = true;
    }
  }
</script>

<svelte:head>
  <title>Log in · YourSplit</title>
  <meta name="description" content="Log in to YourSplit with Google." />
</svelte:head>

<main
  class="relative isolate grid min-h-[calc(100svh-4rem)] place-items-center overflow-x-clip px-6 pt-6 pb-16"
>
  <!-- a soft light behind the card; on black it would read as a grey cloud -->
  <div
    class="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[min(56rem,140vw)] -translate-1/2 bg-radial from-card from-10% to-transparent to-70% dark:hidden"
  ></div>

  <div class="grid w-full max-w-100 justify-items-center">
    <div
      class="relative grid w-full justify-items-center rounded-card bg-card px-5 py-12 shadow-card sm:px-8 md:px-10"
    >
      <Logo wordmark={false} class="[&>svg]:size-11" />
      <h1 class="mt-6 text-xl leading-tight font-semibold tracking-[-0.03em]">
        Log in to YourSplit
      </h1>

      <Button
        size="lg"
        class="mt-10 w-full"
        onclick={signIn}
        disabled={pending}
        aria-busy={pending}
      >
        {#if pending}
          <LoaderIcon class="size-5 animate-spin" />
        {:else}
          <!-- Google's "G", in Google's own colours as its branding guidelines require. -->
          <svg class="size-5" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
        {/if}
        Continue with Google
      </Button>

      <p
        class="absolute inset-x-0 bottom-4 text-center text-xs text-muted-foreground"
        aria-live="polite"
      >
        {#if failed}
          <span transition:fade={{ duration: prefersReducedMotion.current ? 0 : 150 }}>
            That didn’t work. Try again.
          </span>
        {/if}
      </p>
    </div>

    <p class="mt-6 text-center text-xs text-faint-foreground">
      By continuing you agree to the
      <a
        href="/terms"
        class="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Terms
      </a>
      and
      <a
        href="/privacy"
        class="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Privacy
      </a>.
    </p>

    {#if dev}
      <Button href="/dev/login?as=dev" variant="quiet" size="sm" class="mt-4 text-xs">
        Dev sign-in
      </Button>
    {/if}
  </div>
</main>
