<!--
	Copies a link and says so where the finger was: the label morphs into "Copied" (the old one
	leaves upward, the new one arrives from below), then back after two seconds.
-->
<script lang="ts">
	import { blur } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LinkIcon from '@lucide/svelte/icons/link-2';
	import { Button, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.ts';

	let {
		url,
		label = 'Share',
		iconOnly = false,
		variant = 'secondary',
		size = 'default',
		class: className
	}: {
		url: string;
		label?: string;
		/** Draw the icon alone; the label becomes the accessible name. */
		iconOnly?: boolean;
		variant?: ButtonVariant;
		size?: ButtonSize;
		class?: string;
	} = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout>;

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			toast.error("Couldn't copy");
			return;
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}

	const swap = (node: Element, { y }: { y: number }) => {
		const d = prefersReducedMotion.current ? 0 : 150;
		const fade = blur(node, { amount: 2, duration: d, easing: cubicOut });
		return { ...fade, css: (t: number, u: number) => `${fade.css?.(t, u)}; translate: 0 ${u * y}px` };
	};
</script>

<Button {variant} {size} class={className} onclick={copy} aria-label={iconOnly ? (copied ? 'Copied' : label) : undefined}>
	<!-- both labels share one cell while they swap, so the button never jumps -->
	<span class="grid">
		{#key copied}
			<span class="col-start-1 row-start-1 inline-flex items-center justify-center gap-2" in:swap={{ y: 6 }} out:swap={{ y: -6 }}>
				{#if copied}<CheckIcon />{:else}<LinkIcon />{/if}
				{#if !iconOnly}{copied ? 'Copied' : label}{/if}
			</span>
		{/key}
	</span>
</Button>
<span role="status" class="sr-only">{copied ? 'Link copied' : ''}</span>
