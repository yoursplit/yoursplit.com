<!--
	A number whose digits roll: each digit is a column of 0 to 9 that slides to its value, so a
	change rolls rather than flashing through the values in between. Inherits the font size.
-->
<script lang="ts">
  let { value, instant = false }: { value: number | string; instant?: boolean } = $props();

  // keyed by place from the right, so "9" -> "10" rolls the ones and adds a tens column
  const chars = $derived(
    [...String(value)].map((char, i, all) => ({ char, place: all.length - i })),
  );
</script>

<span class="inline-flex leading-none tabular-nums">
  <span class="sr-only">{value}</span>
  {#each chars as { char, place } (place)}
    {#if /\d/.test(char)}
      <!-- the padding gives tight tracking room, so the glyph is never clipped -->
      <span
        class="-mx-[0.08em] inline-block h-[1em] overflow-hidden px-[0.08em]"
        aria-hidden="true"
      >
        <span
          class={['flex flex-col', !instant && 'transition-transform duration-350 ease-out']}
          style:transform="translateY({-Number(char)}em)"
        >
          {#each { length: 10 }, digit}
            <span class="h-[1em]">{digit}</span>
          {/each}
        </span>
      </span>
    {:else}
      <span aria-hidden="true">{char}</span>
    {/if}
  {/each}
</span>
