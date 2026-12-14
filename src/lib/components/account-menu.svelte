<!--
	The avatar, signed in. It opens the account menu: who you are, the accent colour (a row of
	swatches, applied at once), Account and Sign out.
-->
<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { goto } from '$app/navigation';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import Avatar from '#lib/components/avatar.svelte';
	import { ACCENTS, type Accent } from '#lib/accents.ts';
	import { setAccent } from '#lib/account.remote.ts';
	import { authClient } from '#lib/auth-client.ts';

	let { me }: { me: { username: string; name: string; image: string | null; accent: string } } = $props();

	let accent = $derived(me.accent);

	async function pick(next: string) {
		accent = next;
		document.documentElement.dataset.accent = next;
		await setAccent(next as Accent);
	}

	async function signOut() {
		await authClient.signOut();
		document.documentElement.dataset.accent = ACCENTS[0];
		await goto('/', { refreshAll: true });
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="group/trigger relative rounded-full transition-[scale] duration-150 ease-out after:absolute after:-inset-1.5 motion-safe:active:scale-96"
	>
		<Avatar
			person={me}
			class="[&>[data-slot=avatar-fallback]]:transition-colors group-hover/trigger:[&>[data-slot=avatar-fallback]]:bg-foreground/10 group-data-[state=open]/trigger:[&>[data-slot=avatar-fallback]]:bg-foreground/10"
		/>
		<span class="sr-only">Account</span>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" sideOffset={10} class="w-64">
		<DropdownMenu.Label class="grid gap-1 pt-2">
			<span class="truncate text-sm text-foreground">{me.name}</span>
			<span class="truncate">@{me.username}</span>
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.RadioGroup value={accent} onValueChange={pick}>
			<DropdownMenu.GroupHeading>Accent</DropdownMenu.GroupHeading>
			<div
				class="relative flex gap-3 px-2.5 pt-1 pb-2.5 [--step:2.5rem] pointer-coarse:gap-3.5 pointer-coarse:[--step:3.125rem]"
			>
				{#each ACCENTS as id (id)}
					<DropdownMenuPrimitive.RadioItem
						value={id}
						closeOnSelect={false}
						data-accent={id}
						aria-label={id[0].toUpperCase() + id.slice(1)}
						class="swatch size-7 shrink-0 cursor-pointer rounded-full outline-none transition-[scale] duration-150 ease-out hover:scale-108 active:scale-94 pointer-coarse:size-9"
					/>
				{/each}
				<!-- the chosen one wears a ring of ink that slides to the next choice -->
				<span
					class="pointer-events-none absolute top-0 left-1.5 size-9 rounded-full ring-2 ring-foreground transition-transform duration-300 ease-spring pointer-coarse:size-11"
					style:transform="translateX(calc({ACCENTS.indexOf(accent as Accent)} * var(--step)))"
				></span>
			</div>
		</DropdownMenu.RadioGroup>
		<DropdownMenu.Separator />
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a href="/account" {...props}>Account</a>
			{/snippet}
		</DropdownMenu.Item>
		<DropdownMenu.Item onSelect={signOut}>Sign out</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

<style>
	/* Each swatch carries its own data-accent, so it paints its own colour whatever the page wears. */
	:global(.swatch) {
		background: linear-gradient(to bottom, color-mix(in oklab, var(--brand-l) 82%, white), var(--brand-l) 60%);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 40%),
			inset 0 0 0 1px rgb(0 0 0 / 8%);
	}
	:global(.dark .swatch) {
		background: linear-gradient(to bottom, color-mix(in oklab, var(--brand-d) 82%, white), var(--brand-d) 60%);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 30%),
			inset 0 0 0 1px rgb(255 255 255 / 6%);
	}
	:global(.swatch:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 6px;
	}
</style>
