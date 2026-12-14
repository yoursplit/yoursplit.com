<script lang="ts">
	import { RadioGroup } from 'bits-ui';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { deleteAccount, requireMe, updateUsername } from '#lib/account.remote.ts';
	import type { Accent } from '#lib/accents.ts';
	import { authClient } from '#lib/auth-client.ts';
	import AccentSwatches, { applyAccent } from '#lib/components/accent-swatches.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';

	const me = $derived(await requireMe());

	const username = updateUsername.fields.username;
	const typed = $derived(username.value() ?? me.username);
	const saved = $derived(!!updateUsername.result?.saved && typed.trim().toLowerCase() === me.username);

	let accent = $derived(me.accent);

	async function pick(next: string) {
		accent = next as Accent;
		await applyAccent(accent);
	}

	// A full page load, as in the account menu: nothing of the session stays behind.
	async function signOut() {
		await authClient.signOut();
		location.assign('/');
	}

	let deleting = $state(false);

	async function remove() {
		deleting = true;
		try {
			await deleteAccount();
		} catch {
			deleting = false;
			toast.error('Your account could not be deleted. Try again.');
			return;
		}
		location.assign('/');
	}
</script>

<svelte:head>
	<title>Account · YourSplit</title>
</svelte:head>

{#snippet section(title: string, id: string)}
	<h2 {id} class="text-sm font-label tracking-[-0.01em]">{title}</h2>
{/snippet}

<main class="mx-auto grid max-w-160 grid-cols-[minmax(0,1fr)] gap-4 px-6 pt-10 pb-24 md:px-8 md:pt-16">
	<div class="mb-6 flex items-center justify-between gap-4">
		<h1 class="text-[40px] leading-[1.05] font-semibold tracking-[-0.05em]">Account</h1>
		<Button variant="secondary" size="sm" onclick={signOut}>Sign out</Button>
	</div>

	<form {...updateUsername} class="grid gap-3 rounded-card bg-card p-6 shadow-card md:p-8">
		<label for="username" class="w-fit text-sm font-label tracking-[-0.01em]">Username</label>
		<!-- the field reads as the address it makes -->
		<div
			class="flex h-12 items-center rounded-lg bg-muted pl-4 shadow-well transition-[background-color,box-shadow] duration-150 ease-out focus-within:bg-card focus-within:shadow-[0_0_0_1px_var(--input),0_0_0_4px_var(--accent)] has-aria-invalid:shadow-[0_0_0_1px_var(--destructive)]"
		>
			<span class="text-base text-faint-foreground select-none md:text-sm">yoursplit.com/</span>
			<input
				{...username.as('text', me.username)}
				id="username"
				aria-describedby="username-note"
				autocomplete="off"
				autocapitalize="none"
				spellcheck="false"
				maxlength="30"
				class="h-full w-0 flex-1 bg-transparent pr-4 text-base tracking-[-0.01em] outline-none focus-visible:outline-none md:text-sm"
			/>
		</div>
		<div class="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-3">
			<p id="username-note" class="text-xs text-muted-foreground" aria-live="polite">
				{#each username.issues() ?? [] as issue (issue.message)}
					<span class="text-destructive">{issue.message}</span>
				{:else}
					{#if saved}
						<span class="inline-flex items-center gap-1.5 text-foreground">
							<CheckIcon class="size-3.5 stroke-[2.5]" /> Saved
						</span>
					{:else}
						Links to your splits change with it.
					{/if}
				{/each}
			</p>
			<Button
				type="submit"
				variant="secondary"
				class="ml-auto"
				disabled={!!updateUsername.pending || typed.trim().toLowerCase() === me.username}
			>
				Save
			</Button>
		</div>
	</form>

	<section aria-labelledby="accent" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-5 rounded-card bg-card p-6 shadow-card md:p-8">
		{@render section('Accent', 'accent')}
		<RadioGroup.Root value={accent} onValueChange={pick} orientation="horizontal" aria-labelledby="accent" class="py-1">
			<AccentSwatches value={accent}>
				{#snippet item(id, props)}
					<RadioGroup.Item value={id} {...props} />
				{/snippet}
			</AccentSwatches>
		</RadioGroup.Root>
	</section>

	<section aria-labelledby="delete" class="flex items-center justify-between gap-6 rounded-card bg-card p-6 shadow-card md:p-8">
		{@render section('Delete account', 'delete')}
		<Dialog.Root>
			<Dialog.Trigger>
				{#snippet child({ props })}
					<Button variant="destructive" {...props}>Delete</Button>
				{/snippet}
			</Dialog.Trigger>
			<Dialog.Content showCloseButton={false} interactOutsideBehavior={deleting ? 'ignore' : 'close'}>
				<Dialog.Header>
					<Dialog.Title>Delete your account?</Dialog.Title>
					<Dialog.Description>
						Your account and every split you made are deleted for good. People following your splits lose them too.
					</Dialog.Description>
				</Dialog.Header>
				<Dialog.Footer>
					<Dialog.Close>
						{#snippet child({ props })}
							<Button variant="secondary" disabled={deleting} {...props}>Cancel</Button>
						{/snippet}
					</Dialog.Close>
					<Button variant="destructive" onclick={remove} disabled={deleting}>
						{deleting ? 'Deleting…' : 'Delete account'}
					</Button>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>
	</section>
</main>
