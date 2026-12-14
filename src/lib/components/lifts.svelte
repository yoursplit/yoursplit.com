<!--
	One day's lifts: the name on the left edge, its target on the right. Rows rest on hairlines
	inset to the text, which give way beside the row under the pointer and beside the current row
	(the lift that is up), which stands on a filled pill.
-->
<script lang="ts">
	import { target, type Exercise } from '#lib/split.ts';
	import { cn } from '#lib/utils.ts';

	let {
		exercises,
		current = null,
		hot = $bindable(null),
		large = false,
		class: className
	}: {
		exercises: Exercise[];
		/** The lift that is up. */
		current?: number | null;
		/** The row under the pointer, so a drawing beside the list can answer (Week's `hot`). */
		hot?: number | null;
		/** Today's list: 56px rows, and from lg 20px names and 15px targets. */
		large?: boolean;
		class?: string;
	} = $props();
</script>

<ul class={cn('lifts grid grid-cols-[minmax(0,1fr)]', large && 'large', className)} onpointerleave={() => (hot = null)}>
	{#each exercises as exercise, i (exercise.id)}
		<li
			class={[
				'relative flex items-center gap-4 rounded-lg transition-colors duration-150 ease-out hover:bg-muted',
				large ? 'h-12 px-5 md:px-4 lg:h-14' : 'min-h-13 px-3',
				i === current && 'bg-muted'
			]}
			data-current={i === current || undefined}
			onpointerenter={(event) => event.pointerType === 'mouse' && (hot = i)}
		>
			<span class={['min-w-0 flex-1 truncate font-label tracking-[-0.01em]', large && 'lg:text-xl lg:tracking-[-0.02em]']}>
				{exercise.name}
			</span>
			<span
				class={[
					'shrink-0 font-mono text-xs leading-none tabular-nums',
					i === current ? 'text-foreground' : 'text-muted-foreground',
					large && 'lg:text-sm'
				]}
			>
				{target(exercise)}
			</span>
		</li>
	{/each}
</ul>

<style>
	li + li::before {
		content: '';
		position: absolute;
		top: 0;
		inset-inline: 0.75rem;
		height: 1px;
		background: var(--border);
		transition: opacity 150ms var(--ease-out);
		pointer-events: none;
	}
	.large li + li::before {
		inset-inline: 1rem;
	}
	@media (width < 45rem) {
		.large li + li::before {
			inset-inline: 1.25rem;
		}
	}
	li[data-current]::before,
	li[data-current] + li::before {
		opacity: 0;
	}
	@media (hover: hover) {
		li:hover::before,
		li:hover + li::before {
			opacity: 0;
		}
	}
</style>
