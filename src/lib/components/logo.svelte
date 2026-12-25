<!--
	"Fork": three capsules that make a Y, one path splitting into two. The arms are ink and the
	stem takes the brand colour, so the mark follows the colour a person picks.
-->
<script lang="ts">
  import { cn } from '#lib/utils.ts';

  let { wordmark = true, class: className }: { wordmark?: boolean; class?: string } = $props();
</script>

<span class={cn('inline-flex items-center gap-2 text-foreground', className)}>
  <svg
    class="size-[22px]"
    viewBox="0 0 24 24"
    fill="none"
    stroke-width="4.6"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M4.6 3.2l4.4 5.9M19.4 3.2L15 9.1" stroke="currentColor" />
    <path d="M12 14.2v6.6" class="stroke-brand" />
  </svg>
  {#if wordmark}
    <span class="text-xl leading-none font-semibold tracking-[-0.04em]">YourSplit</span>
  {/if}
</span>
