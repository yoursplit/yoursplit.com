<!--
	The avatar, signed in. It opens the account menu: who you are, the accent colour (a row of
	swatches, applied at once), Account and Sign out.
-->
<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import Avatar from '#lib/components/avatar.svelte';
	import AccentSwatches, { applyAccent } from '#lib/components/accent-swatches.svelte';
	import type { Accent } from '#lib/accents.ts';
	import { authClient } from '#lib/auth-client.ts';

	let { me }: { me: { username: string; name: string; image: string | null; accent: string } } = $props();

	let accent = $derived(me.accent);

	async function pick(next: string) {
		accent = next;
		await applyAccent(next as Accent);
	}

	// A full page load, so nothing of the signed-in session stays behind in the client (a cached
	// query on a page that needs sign-in would otherwise send you on to /login).
	async function signOut() {
		await authClient.signOut();
		location.assign('/');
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
			<div class="px-2.5 pt-1 pb-2.5">
				<AccentSwatches value={accent}>
					{#snippet item(id, props)}
						<DropdownMenuPrimitive.RadioItem value={id} closeOnSelect={false} {...props} />
					{/snippet}
				</AccentSwatches>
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

