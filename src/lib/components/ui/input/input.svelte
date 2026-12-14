<script lang="ts">
	import { cn, type WithElementRef } from "#lib/utils.js";
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";

	type InputType = Exclude<HTMLInputTypeAttribute, "file">;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, "type"> &
			({ type: "file"; files?: FileList | null } | { type?: InputType; files?: undefined })
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		"data-slot": dataSlot = "input",
		...restProps
	}: Props = $props();
</script>

{#if type === "file"}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"bg-muted shadow-well h-10 w-full min-w-0 rounded-md px-3.5 text-base tracking-[-0.01em] transition-[background-color,box-shadow] duration-150 ease-out outline-none placeholder:text-faint-foreground focus-visible:bg-card focus-visible:shadow-[0_0_0_1px_var(--input),0_0_0_4px_var(--accent)] aria-invalid:shadow-[0_0_0_1px_var(--destructive)] md:text-sm file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
			className
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"bg-muted shadow-well h-10 w-full min-w-0 rounded-md px-3.5 text-base tracking-[-0.01em] transition-[background-color,box-shadow] duration-150 ease-out outline-none placeholder:text-faint-foreground focus-visible:bg-card focus-visible:shadow-[0_0_0_1px_var(--input),0_0_0_4px_var(--accent)] aria-invalid:shadow-[0_0_0_1px_var(--destructive)] md:text-sm file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
			className
		)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}
