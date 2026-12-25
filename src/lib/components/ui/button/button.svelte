<script lang="ts" module>
  import { type VariantProps, tv } from 'tailwind-variants';
  import { cn, type WithElementRef } from '#lib/utils.js';
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

  // Pills that press in (scale) rather than nudge down. The ::after gives every size a 44px touch target.
  export const buttonVariants = tv({
    base: "group/button relative inline-flex shrink-0 touch-manipulation items-center justify-center gap-2 rounded-full text-sm font-label tracking-[-0.01em] whitespace-nowrap transition-[scale,background-color,box-shadow,color] duration-150 ease-out select-none after:absolute after:inset-x-0 after:-inset-y-0.5 disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive/40 motion-safe:active:not-aria-[haspopup]:scale-[0.97] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:stroke-[1.75] [&_svg:not([class*='size-'])]:size-4",
    variants: {
      variant: {
        /** Ink: the one main action on a screen. */
        default:
          'bg-primary text-primary-foreground shadow-primary hover:bg-primary/90 dark:font-[560]',
        /** A white pill on the page: every other action. */
        secondary: 'bg-card text-foreground shadow-raised hover:shadow-raised-hover',
        outline: 'bg-transparent text-foreground ring-1 ring-input ring-inset hover:bg-muted',
        ghost: 'text-foreground hover:bg-muted active:bg-accent aria-expanded:bg-muted',
        /** A ghost in the second text colour, for links in the bars. */
        quiet: 'text-muted-foreground hover:bg-muted hover:text-foreground active:bg-accent',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/15 dark:bg-destructive/20 dark:hover:bg-destructive/30',
        link: 'text-foreground underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 after:-inset-1.5',
        lg: 'h-12 px-[22px]',
        /** The one thumb action of a screen (Start, Finish). */
        xl: "h-16 px-8 text-xl font-semibold tracking-[-0.03em] dark:font-semibold [&_svg:not([class*='size-'])]:size-[22px]",
        icon: 'size-10 after:-inset-0.5',
        'icon-sm': 'size-8 after:-inset-1.5',
        'icon-lg': 'size-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  });

  export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
  export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

  export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
    WithElementRef<HTMLAnchorAttributes> & {
      variant?: ButtonVariant;
      size?: ButtonSize;
    };
</script>

<script lang="ts">
  let {
    class: className,
    variant = 'default',
    size = 'default',
    ref = $bindable(null),
    href = undefined,
    type = 'button',
    disabled,
    children,
    ...restProps
  }: ButtonProps = $props();
</script>

{#if href}
  <a
    bind:this={ref}
    data-slot="button"
    class={cn(buttonVariants({ variant, size }), className)}
    href={disabled ? undefined : href}
    aria-disabled={disabled}
    role={disabled ? 'link' : undefined}
    tabindex={disabled ? -1 : undefined}
    {...restProps}
  >
    {@render children?.()}
  </a>
{:else}
  <button
    bind:this={ref}
    data-slot="button"
    class={cn(buttonVariants({ variant, size }), className)}
    {type}
    {disabled}
    {...restProps}
  >
    {@render children?.()}
  </button>
{/if}
