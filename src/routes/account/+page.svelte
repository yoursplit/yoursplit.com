<script lang="ts">
	import { RadioGroup } from 'bits-ui';
	import { toast } from 'svelte-sonner';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { deleteAccount, requireMe, updateProfile } from '#lib/account.remote.ts';
	import type { Accent } from '#lib/accents.ts';
	import { signOut } from '#lib/auth-client.ts';
	import AccentSwatches, { applyAccent } from '#lib/components/accent-swatches.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';

	const me = $derived(await requireMe());

	const { name, username } = updateProfile.fields;
	const unchanged = $derived(
		(name.value() ?? me.name).trim() === me.name &&
			(username.value() ?? me.username).trim().toLowerCase() === me.username
	);
	const saved = $derived(!!updateProfile.result?.saved && unchanged);

	let accent = $derived(me.accent);

	async function pick(next: string) {
		const previous = accent;
		accent = next as Accent;
		if (!(await applyAccent(accent))) accent = previous;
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

<main class="mx-auto grid max-w-160 grid-cols-[minmax(0,1fr)] gap-4 px-3 pt-10 pb-24 md:px-8 md:pt-16">
	<div class="mb-6 flex items-center justify-between gap-4 px-5 md:px-0">
		<h1 class="text-[40px] leading-[1.05] font-semibold tracking-[-0.05em]">Account</h1>
		<Button variant="secondary" size="sm" onclick={signOut}>Sign out</Button>
	</div>

	<form {...updateProfile} class="grid gap-3 rounded-card bg-card p-5 shadow-card md:p-8">
		<label for="name" class="w-fit text-sm font-label tracking-[-0.01em]">Name</label>
		<Input
			{...name.as('text', me.name)}
			id="name"
			aria-describedby="name-note"
			autocomplete="name"
			maxlength={60}
			class="h-12 rounded-lg px-4"
		/>
		<p id="name-note" class="mb-3 text-xs text-muted-foreground" aria-live="polite">
			{#each name.issues() ?? [] as issue (issue.message)}
				<span class="text-destructive">{issue.message}</span>
			{:else}
				Shown on your profile and splits.
			{/each}
		</p>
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
				disabled={!!updateProfile.pending || unchanged}
			>
				Save
			</Button>
		</div>
	</form>

	<section aria-labelledby="accent" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-5 rounded-card bg-card p-5 shadow-card md:p-8">
		<h2 id="accent" class="text-sm font-label tracking-[-0.01em]">Accent</h2>
		<RadioGroup.Root value={accent} onValueChange={pick} orientation="horizontal" aria-labelledby="accent" class="py-1">
			<AccentSwatches value={accent}>
				{#snippet item(id, props)}
					<RadioGroup.Item value={id} {...props} />
				{/snippet}
			</AccentSwatches>
		</RadioGroup.Root>
	</section>

	<section aria-labelledby="delete" class="flex items-center justify-between gap-6 rounded-card bg-card p-5 shadow-card md:p-8">
		<h2 id="delete" class="text-sm font-label tracking-[-0.01em]">Delete account</h2>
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
						Your account and splits are deleted for good.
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
