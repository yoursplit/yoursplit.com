<!--
	A short text page (Privacy, Terms): a narrow column, the title, when it last changed, then
	the text. Headings and paragraphs inside take their style from here.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, updated, children }: { title: string; updated: string; children: Snippet } =
    $props();
</script>

<main
  class="mx-auto max-w-140 px-8 pt-12 pb-24 md:pt-20 [&_a]:text-foreground [&_a]:underline [&_a]:decoration-input [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground [&_h2]:mt-10 [&_h2]:text-sm [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_p]:mt-3 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-muted-foreground"
>
  <h1 class="text-[40px] leading-[1.05] font-semibold tracking-[-0.05em]">{title}</h1>
  <div class="mt-4 mb-12 text-xs text-faint-foreground">Last updated {updated}</div>
  {@render children()}
</main>
