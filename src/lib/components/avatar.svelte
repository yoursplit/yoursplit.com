<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.ts';

	let {
		person,
		class: className
	}: { person: { name: string; image: string | null }; class?: string } = $props();

	// "Sam Lifts" -> "SL"
	const initials = $derived(
		person.name
			.split(/\s+/)
			.filter(Boolean)
			.map((word) => word[0])
			.filter((_, i, all) => i === 0 || i === all.length - 1)
			.join('')
			.toUpperCase()
	);
</script>

<Avatar.Root class={className}>
	{#if person.image}
		<!-- Google's image host refuses requests that carry a referrer. -->
		<Avatar.Image src={person.image} alt="" referrerpolicy="no-referrer" />
	{/if}
	<Avatar.Fallback>{initials}</Avatar.Fallback>
</Avatar.Root>
