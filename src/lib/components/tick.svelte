<!--
	A round check: the fill pops and the mark draws. Only the picture; the row around it is the
	control (a button with aria-pressed, or a checkbox).
-->
<script lang="ts">
  let { checked }: { checked: boolean } = $props();
</script>

<span
  class="group/tick relative grid size-6 shrink-0 rounded-full bg-card shadow-[inset_0_0_0_1.5px_var(--input)]"
  data-checked={checked || undefined}
  aria-hidden="true"
>
  <span
    class="grid scale-50 place-items-center rounded-full bg-brand text-brand-foreground opacity-0 transition-[scale,opacity] duration-120 ease-out group-data-checked/tick:scale-100 group-data-checked/tick:opacity-100 group-data-checked/tick:duration-400 group-data-checked/tick:ease-bounce"
  >
    <svg
      class="size-4"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d="M3.75 8.5l2.75 2.75 5.75-6.5"
        pathLength="1"
        class="[stroke-dasharray:1] [stroke-dashoffset:1] group-data-checked/tick:transition-[stroke-dashoffset] group-data-checked/tick:delay-60 group-data-checked/tick:duration-200 group-data-checked/tick:ease-out group-data-checked/tick:[stroke-dashoffset:0]"
      />
    </svg>
  </span>
</span>
