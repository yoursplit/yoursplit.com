<script lang="ts">
  import { mode } from 'mode-watcher';
  import { Toaster as Sonner, type ToasterProps as SonnerProps } from 'svelte-sonner';
  import Loader2Icon from '@lucide/svelte/icons/loader-2';
  import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
  import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
  import InfoIcon from '@lucide/svelte/icons/info';
  import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';

  let { ...restProps }: SonnerProps = $props();
</script>

<!-- An ink pill at the foot of the screen; on a phone it sits above the dock. -->
<Sonner
  theme={mode.current}
  position="bottom-center"
  offset={24}
  mobileOffset={{ bottom: 96 }}
  class="toaster group"
  style="--normal-bg: var(--color-primary); --normal-text: var(--color-primary-foreground); --normal-border: transparent; --border-radius: 9999px;"
  toastOptions={{
    classes: {
      toast:
        'min-h-12! py-2! pl-5! pr-2! gap-2.5! text-sm! font-label! tracking-[-0.01em] shadow-overlay!',
      actionButton:
        'h-8! rounded-full! px-3! text-sm! font-label! bg-primary-foreground/15! text-primary-foreground!',
    },
  }}
  {...restProps}
>
  {#snippet loadingIcon()}
    <Loader2Icon class="size-4 animate-spin" />
  {/snippet}
  {#snippet successIcon()}
    <CircleCheckIcon class="size-4" />
  {/snippet}
  {#snippet errorIcon()}
    <OctagonXIcon class="size-4" />
  {/snippet}
  {#snippet infoIcon()}
    <InfoIcon class="size-4" />
  {/snippet}
  {#snippet warningIcon()}
    <TriangleAlertIcon class="size-4" />
  {/snippet}
</Sonner>
