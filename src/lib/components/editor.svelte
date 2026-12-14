<!--
	The split editor, for a new split and for one you own. The name, then the week card: the week
	switches days, the day takes a name, and its lifts are typed, stepped, moved and removed. Nothing
	is saved until Save; leaving with changes asks first.
-->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly, slide } from 'svelte/transition';
	import * as v from 'valibot';
	import { toast } from 'svelte-sonner';
	import { beforeNavigate, goto } from '$app/navigation';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import GripVerticalIcon from '@lucide/svelte/icons/grip-vertical';
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { deleteSplit, saveSplit } from '#lib/splits.remote.ts';
	import { SplitSchema, WEEKDAYS, emptyWeek, target, totalSets, type Day } from '#lib/split.ts';
	import Roll from '#lib/components/roll.svelte';
	import Stepper from '#lib/components/stepper.svelte';
	import Week from '#lib/components/week.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';

	let {
		split,
		username
	}: {
		/** The split being edited; none for a new one. */
		split?: { id: string; slug: string; name: string; days: Day[] };
		/** Its owner: Cancel and Delete go back to their pages. */
		username: string;
	} = $props();

	// A copy to work on: what is on the server stays as it was until Save.
	const draft = $state(untrack(() => ({ name: split?.name ?? '', days: structuredClone(split?.days ?? emptyWeek()) })));
	const initial = JSON.stringify(draft);
	const dirty = $derived(JSON.stringify(draft) !== initial);
	const back = $derived(split ? `/${username}/${split.slug}` : `/${username}`);

	let day = $state(Math.max(0, draft.days.findIndex((d) => d.exercises.length)));
	let dir = $state(1);
	const lifts = $derived(draft.days[day].exercises);
	/** Training days to copy from. */
	const sources = $derived([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== day && draft.days[i].exercises.length));

	/** The row showing its sets and reps, and the row under the mouse: the week cuts its bar for them. */
	let open = $state<string | null>(null);
	let pointed = $state<number | null>(null);
	const openAt = $derived(lifts.findIndex((lift) => lift.id === open));
	const hot = $derived(pointed ?? (openAt < 0 ? null : openAt));

	const ms = (n: number) => (prefersReducedMotion.current ? 0 : n);

	function select(i: number) {
		dir = i > day ? 1 : -1;
		day = i;
		open = null;
		pointed = null;
	}

	const focus = (id: string) => document.getElementById(id)?.focus();

	async function add() {
		if (lifts.length >= 20) return;
		const id = crypto.randomUUID();
		lifts.push({ id, name: '', sets: 3, reps: '10-12' });
		await tick();
		focus(`lift-${id}`);
	}

	/** Enter goes down the list, and past the last lift starts the next one. */
	function onenter(event: KeyboardEvent, i: number) {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		if (i < lifts.length - 1) focus(`lift-${lifts[i + 1].id}`);
		else if (lifts[i].name.trim()) add();
	}

	function remove(i: number) {
		const list = lifts;
		const [lift] = $state.snapshot(list.splice(i, 1));
		open = null;
		toast('Removed', { action: { label: 'Undo', onClick: () => list.splice(i, 0, lift) } });
	}

	function clear() {
		const at = day;
		const was = $state.snapshot(draft.days[at]);
		draft.days[at] = { title: '', exercises: [] };
		toast('Day cleared', { action: { label: 'Undo', onClick: () => (draft.days[at] = was) } });
	}

	function copy(from: number) {
		const source = draft.days[from];
		draft.days[day] = {
			title: source.title,
			exercises: source.exercises.map((lift) => ({ ...lift, id: crypto.randomUUID() }))
		};
	}

	function move(from: number, to: number) {
		const [lift] = lifts.splice(from, 1);
		lifts.splice(to, 0, lift);
	}

	// Reorder by the grip: the row follows the pointer and trades places with a neighbour once it is
	// dragged past half of it. Arrow keys on the grip do the same a step at a time.
	let dragging = $state<{ id: string; y: number } | null>(null);
	let grabbedAt = 0;
	let moved = $state('');

	function grab(event: PointerEvent & { currentTarget: HTMLElement }, id: string) {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		grabbedAt = event.clientY;
		dragging = { id, y: 0 };
	}

	function drag(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (!dragging) return;
		const row = event.currentTarget.closest('li');
		const i = lifts.findIndex((lift) => lift.id === dragging?.id);
		const next = row?.nextElementSibling as HTMLElement | null;
		const prev = row?.previousElementSibling as HTMLElement | null;
		let y = event.clientY - grabbedAt;
		if (next && y > next.offsetHeight / 2) {
			grabbedAt += next.offsetHeight;
			y -= next.offsetHeight;
			move(i, i + 1);
		} else if (prev && y < -prev.offsetHeight / 2) {
			grabbedAt -= prev.offsetHeight;
			y += prev.offsetHeight;
			move(i, i - 1);
		}
		dragging.y = y;
	}

	async function nudge(event: KeyboardEvent & { currentTarget: HTMLElement }, i: number) {
		const to = i + ({ ArrowUp: -1, ArrowDown: 1 }[event.key] ?? 0);
		if (to === i) return;
		event.preventDefault();
		if (to < 0 || to >= lifts.length) return;
		const grip = event.currentTarget;
		move(i, to);
		moved = `Moved to ${to + 1} of ${lifts.length}`;
		await tick();
		grip.focus();
	}

	// Problems show once Save has been pressed, and go away as each is fixed.
	let checked = $state(false);
	const problems = $derived.by(() => {
		const found: Record<string, string> = {};
		if (!checked) return found;
		for (const issue of v.safeParse(SplitSchema, draft).issues ?? []) found[v.getDotPath(issue) ?? ''] ??= issue.message;
		return found;
	});

	/** Bring a problem into view: its day, its row, then the field itself. */
	async function reveal(path: string) {
		const [, d, , e, field] = path.split('.');
		if (d === undefined) return focus('split-name');
		if (+d !== day) select(+d);
		const lift = e === undefined ? undefined : lifts[+e];
		if (lift) open = lift.id;
		await tick();
		if (!lift) focus(`day-title-${day}`);
		else focus(field === 'reps' ? `reps-${lift.id}` : `lift-${lift.id}`);
	}

	let saving = $state(false);
	let deleting = $state(false);
	let confirming = $state(false);
	/** Set once saved or deleted, so leaving no longer asks. */
	let done = false;

	async function save() {
		if (split && !dirty) return goto(back);
		checked = true;
		const result = v.safeParse(SplitSchema, draft);
		if (!result.success) return reveal(v.getDotPath(result.issues[0]) ?? 'name');
		saving = true;
		try {
			const saved = await saveSplit({ id: split?.id, ...result.output });
			done = true;
			await goto(`/${saved.username}/${saved.slug}`, { refreshAll: true });
		} catch {
			toast("Couldn't save. Try again.");
			saving = false;
		}
	}

	async function destroy() {
		if (!split) return;
		deleting = true;
		try {
			await deleteSplit(split.id);
			done = true;
			await goto(`/${username}`, { refreshAll: true });
		} catch {
			toast("Couldn't delete. Try again.");
			deleting = false;
		}
	}

	// Leaving with changes asks first: the browser asks when the page would unload, this page otherwise.
	let leave = $state<(() => void) | null>(null);
	beforeNavigate((navigation) => {
		if (done || !dirty) return;
		navigation.cancel();
		if (navigation.willUnload) return;
		leave = () => {
			done = true;
			if (navigation.type === 'popstate') history.go(navigation.delta);
			else if (navigation.to) goto(navigation.to.url);
		};
	});

	/** One line for a name field: a pasted line break becomes a space. */
	const oneLine = (text: string) => text.replace(/\s*\n\s*/g, ' ');

	/** Grow in and out from nothing, so the rows under it slide rather than jump. */
	function grow(node: HTMLElement) {
		const height = node.offsetHeight;
		return { duration: ms(250), easing: cubicOut, css: (t: number) => `height: ${t * height}px; opacity: ${t}; overflow: hidden` };
	}
</script>

<main class="isolate mx-auto grid max-w-176 gap-6 px-3 pt-2 pb-10 md:gap-8 md:px-8 md:pt-6 md:pb-16 lg:max-w-256 lg:gap-14 lg:pt-10 lg:pb-24">
	<header class="grid justify-items-start gap-5 px-5 md:px-0 lg:justify-items-center lg:gap-6">
		<div class="grid w-full justify-items-start lg:justify-items-center">
			<label for="split-name" class="sr-only">Split name</label>
			<textarea
				id="split-name"
				rows="1"
				bind:value={() => draft.name, (text) => (draft.name = oneLine(text))}
				maxlength="60"
				placeholder="Name it"
				autocomplete="off"
				autocapitalize="words"
				enterkeyhint="next"
				spellcheck="false"
				aria-invalid={!!problems.name || undefined}
				aria-describedby={problems.name ? 'split-name-problem' : undefined}
				class="-mx-3 -my-1 block w-[calc(100%+1.5rem)] resize-none overflow-hidden rounded-xl bg-transparent px-3 pt-1 pb-1.5 text-[36px] leading-none font-semibold tracking-display transition-colors duration-150 ease-out field-sizing-content placeholder:text-faint-foreground focus-visible:bg-muted focus-visible:outline-none lg:w-auto lg:max-w-160 lg:min-w-[4ch] lg:px-4 lg:text-center lg:text-[40px] lg:leading-[1.05] lg:tracking-[-0.05em]"
				onkeydown={(event) => {
					if (event.key !== 'Enter') return;
					event.preventDefault();
					focus(`day-title-${day}`);
				}}
				{@attach (node) => {
					if (!split) node.focus();
				}}
			></textarea>
			{#if problems.name}
				<p id="split-name-problem" class="mt-2 text-xs text-destructive">{problems.name}</p>
			{/if}
		</div>

		<div class="flex w-full gap-2 md:w-auto">
			<Button size="lg" class="min-w-28 max-md:flex-1" onclick={save} disabled={saving} aria-busy={saving}>
				<span class={[saving && 'invisible']}>Save</span>
				{#if saving}<Loader2Icon class="absolute animate-spin" />{/if}
			</Button>
			<Button href={back} variant="secondary" size="lg">Cancel</Button>
			{#if split}
				<Button variant="secondary" size="lg" class="w-13 px-0" onclick={() => (confirming = true)}>
					<Trash2Icon />
					<span class="sr-only">Delete split</span>
				</Button>
			{/if}
		</div>
	</header>

	<section
		aria-label="The week"
		class="relative rounded-card bg-card p-2 shadow-card before:absolute before:-inset-4 before:-z-10 before:rounded-[44px] before:bg-card/60 before:blur-lg md:p-3 dark:before:hidden"
	>
		<div class="grid gap-6 px-3 pt-4 pb-1 md:px-4 md:pt-5 md:pb-2 lg:grid-cols-[minmax(0,208px)_minmax(0,1fr)] lg:gap-x-12 lg:px-3 lg:pt-7 lg:pb-5">
			<div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 lg:grid-cols-1 lg:content-end">
				<label for="day-title-{day}" class="font-label tracking-[-0.01em] text-muted-foreground">{WEEKDAYS[day]}</label>
				<div class="col-start-1 mt-1 grid justify-items-start lg:mt-0">
					{#key day}
						<textarea
							id="day-title-{day}"
							rows="1"
							bind:value={() => draft.days[day].title, (text) => (draft.days[day].title = oneLine(text))}
							maxlength="40"
							placeholder={lifts.length ? 'Name it' : 'Rest'}
							autocomplete="off"
							autocapitalize="words"
							enterkeyhint="next"
							spellcheck="false"
							class="col-start-1 row-start-1 -mx-3 -my-1 block max-w-[calc(100%+1.5rem)] min-w-[4ch] resize-none overflow-hidden rounded-xl bg-transparent px-3 pt-1 pb-1.5 text-[28px] leading-[1.05] font-semibold tracking-[-0.045em] transition-colors duration-150 ease-out field-sizing-content placeholder:text-faint-foreground focus-visible:bg-muted focus-visible:outline-none lg:text-[40px] lg:tracking-[-0.05em]"
							in:fly={{ x: dir * 24, duration: ms(300) }}
							out:fly={{ x: dir * -24, duration: ms(120) }}
							onkeydown={(event) => {
								if (event.key !== 'Enter') return;
								event.preventDefault();
								if (lifts.length) focus(`lift-${lifts[0].id}`);
								else add();
							}}
						></textarea>
					{/key}
				</div>
				<dl
					class={[
						'col-start-2 row-span-2 row-start-1 flex gap-5 self-end lg:col-start-1 lg:row-span-1 lg:row-start-auto lg:mt-5 lg:mb-8 lg:gap-6',
						!lifts.length && '[&_dd]:text-faint-foreground'
					]}
				>
					{#each [{ term: 'lifts', value: lifts.length }, { term: 'sets', value: totalSets(draft.days[day]) }] as total (total.term)}
						<div class="flex flex-col-reverse items-end gap-1 lg:flex-row-reverse lg:items-baseline lg:justify-end lg:gap-1.5">
							<dt class="text-xs font-label text-muted-foreground lg:text-sm lg:tracking-[-0.01em]">{total.term}</dt>
							<dd class="text-[28px] font-semibold tracking-[-0.04em] transition-colors duration-180 ease-out lg:text-[40px]">
								<Roll value={total.value} />
							</dd>
						</div>
					{/each}
				</dl>
			</div>
			<Week
				days={draft.days}
				bind:selected={() => day, select}
				{hot}
				class="[--bar-w:48px] [--cap:132px] md:[--cap:144px] lg:[--bar-w:60px] lg:[--cap:180px]"
			/>
		</div>

		<div class="grid pt-1">
			{#key day}
				<div class="col-start-1 row-start-1" in:fly={{ x: dir * 12, duration: ms(300), delay: ms(100) }} out:fly={{ x: dir * -8, duration: ms(100) }}>
					{#if lifts.length}
						<ul class="grid grid-cols-[minmax(0,1fr)]" onpointerleave={() => (pointed = null)}>
							{#each lifts as lift, i (lift.id)}
								{@const held = dragging?.id === lift.id}
								{@const shown = held || open === lift.id}
								{@const problem = problems[`days.${day}.exercises.${i}.name`] ?? problems[`days.${day}.exercises.${i}.reps`]}
								<li
									class={['group relative rounded-lg bg-card', held && 'z-10 scale-[1.02] shadow-floating']}
									style:translate={held ? `0 ${dragging?.y}px` : undefined}
									animate:flip={{ duration: held ? 0 : ms(250), easing: cubicOut }}
									transition:grow
									onpointerenter={(event) => event.pointerType === 'mouse' && (pointed = i)}
								>
									<div class="flex min-h-13 items-center gap-2 rounded-lg pr-1 pl-3 transition-colors duration-150 ease-out hover:bg-muted">
										<label for="lift-{lift.id}" class="sr-only">Lift {i + 1}</label>
										<input
											id="lift-{lift.id}"
											bind:value={lift.name}
											maxlength="60"
											placeholder="Lift name"
											autocomplete="off"
											autocapitalize="words"
											enterkeyhint="next"
											aria-invalid={!!problems[`days.${day}.exercises.${i}.name`] || undefined}
											class="h-13 min-w-0 flex-1 scroll-my-28 bg-transparent font-label text-base tracking-[-0.01em] outline-none placeholder:text-faint-foreground md:text-sm"
											onfocus={() => (open = lift.id)}
											onkeydown={(event) => onenter(event, i)}
										/>
										<button
											type="button"
											aria-expanded={open === lift.id}
											aria-label="Sets and reps, {target(lift)}"
											class={[
												'-mx-2 shrink-0 cursor-pointer rounded-md px-2 py-1.5 font-mono text-xs tabular-nums transition-[translate,color] duration-180 ease-out hover:text-foreground',
												open === lift.id ? 'text-foreground' : 'text-muted-foreground',
												!shown && 'translate-x-9 group-focus-within:translate-x-0 group-hover:translate-x-0'
											]}
											onclick={() => (open = open === lift.id ? null : lift.id)}
										>
											{target(lift)}
										</button>
										<button
											type="button"
											aria-label="Move {lift.name || 'lift'}, use the arrow keys"
											class={[
												'grid h-11 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-faint-foreground transition-[opacity,visibility,color] duration-150 ease-out active:cursor-grabbing active:text-foreground',
												!shown && 'invisible opacity-0 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100'
											]}
											onpointerdown={(event) => grab(event, lift.id)}
											onpointermove={drag}
											onpointerup={() => (dragging = null)}
											onpointercancel={() => (dragging = null)}
											onkeydown={(event) => nudge(event, i)}
										>
											<GripVerticalIcon />
										</button>
									</div>
									{#if problem}
										<p class="-mt-2 px-3 pb-3 text-xs text-destructive">{problem}</p>
									{/if}
									{#if open === lift.id}
										<div transition:slide={{ duration: ms(200), easing: cubicOut }}>
											<div class="grid grid-cols-[minmax(0,1fr)] gap-2 px-3 pt-0.5 pb-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:pl-[30px]">
												<Stepper bind:value={lift.sets} min={1} max={20} unit="sets" />
												<label
													class="flex h-14 cursor-text items-center justify-center gap-[5px] rounded-[18px] bg-muted px-4 font-label tracking-[-0.01em] shadow-well transition-[background-color,box-shadow] duration-150 ease-out focus-within:bg-card focus-within:shadow-[0_0_0_1px_var(--input),0_0_0_4px_var(--accent)] has-aria-invalid:shadow-[0_0_0_1px_var(--destructive)]"
												>
													<input
														id="reps-{lift.id}"
														bind:value={lift.reps}
														maxlength="12"
														placeholder="8-12"
														autocomplete="off"
														autocapitalize="off"
														spellcheck="false"
														enterkeyhint="next"
														aria-invalid={!!problems[`days.${day}.exercises.${i}.reps`] || undefined}
														size={Math.max(lift.reps.length, 2)}
														class="min-w-[2ch] scroll-my-28 bg-transparent text-right text-base outline-none field-sizing-content placeholder:text-faint-foreground md:text-sm"
														onkeydown={(event) => onenter(event, i)}
													/>
													<span class="text-muted-foreground">reps</span>
												</label>
												<Button variant="quiet" class="justify-self-start" onclick={() => remove(i)}>Remove</Button>
											</div>
										</div>
									{/if}
								</li>
							{/each}
						</ul>
						<div class="flex items-center justify-between gap-2 pt-3">
							<Button variant="quiet" onclick={clear}>Clear day</Button>
							{#if lifts.length < 20}
								<Button variant="ghost" onclick={add}><PlusIcon />Add lift</Button>
							{/if}
						</div>
					{:else}
						<div class="flex min-h-36 flex-wrap items-center justify-center gap-2 px-3 pt-2 pb-5">
							<Button variant="secondary" onclick={add}><PlusIcon />Add lift</Button>
							{#if sources.length}
								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<Button variant="ghost" {...props}><CopyIcon />Copy a day</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="center" class="min-w-52">
										{#each sources as i (i)}
											<DropdownMenu.Item onSelect={() => copy(i)} class="justify-between gap-6">
												{WEEKDAYS[i]}
												<span class="truncate text-muted-foreground">{draft.days[i].title}</span>
											</DropdownMenu.Item>
										{/each}
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							{/if}
						</div>
					{/if}
				</div>
			{/key}
		</div>
		<p class="sr-only" aria-live="polite">{moved}</p>
	</section>
</main>

<Dialog.Root bind:open={() => leave !== null, (value) => !value && (leave = null)}>
	<Dialog.Content showCloseButton={false}>
		<Dialog.Header>
			<Dialog.Title>Discard your changes?</Dialog.Title>
		</Dialog.Header>
		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button variant="secondary" {...props}>Keep editing</Button>
				{/snippet}
			</Dialog.Close>
			<Button variant="destructive" onclick={() => leave?.()}>Discard</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

{#if split}
	<Dialog.Root bind:open={confirming}>
		<Dialog.Content showCloseButton={false} interactOutsideBehavior={deleting ? 'ignore' : 'close'}>
			<Dialog.Header>
				<Dialog.Title>Delete this split?</Dialog.Title>
				<Dialog.Description>It is gone for good, and anyone following it loses it.</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button variant="secondary" disabled={deleting} {...props}>Cancel</Button>
					{/snippet}
				</Dialog.Close>
				<Button variant="destructive" onclick={destroy} disabled={deleting}>
					{deleting ? 'Deleting…' : 'Delete'}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}

<style>
	/* rows rest on hairlines inset to the text, which give way beside the row under the pointer */
	li + li::before {
		content: '';
		position: absolute;
		z-index: 1;
		top: 0;
		inset-inline: 0.75rem;
		height: 1px;
		background: var(--border);
		transition: opacity 150ms var(--ease-out);
		pointer-events: none;
	}
	@media (hover: hover) {
		li:hover::before,
		li:hover + li::before {
			opacity: 0;
		}
	}
</style>
