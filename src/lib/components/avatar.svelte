<script lang="ts">
  import type { Character } from '#lib/character.ts';
  import * as Avatar from '#lib/components/ui/avatar/index.ts';

  let { person, class: className }: { person: Character; class?: string } = $props();
  const id = $props.id();
  const ink = `url(#ink-${id})`;
  const gear = `url(#gear-${id})`;
</script>

<!-- A close-up rendered with the page, including on a list of splits. No canvas per person. -->
<Avatar.Root class={className} aria-hidden="true">
  <Avatar.Fallback class="overflow-hidden">
    <svg viewBox="0 0 100 100" class="size-full" data-accent={person.accent}>
      <defs>
        <radialGradient id="ink-{id}" cx="32%" cy="20%" r="80%">
          <stop stop-color="var(--figure-light)" />
          <stop offset=".8" stop-color="var(--figure-ink)" />
          <stop offset="1" stop-color="var(--figure-rim)" />
        </radialGradient>
        <linearGradient id="gear-{id}" x2="0.25" y2="1">
          <stop stop-color="var(--brand-d)" />
          <stop offset=".55" stop-color="var(--brand-l)" />
          <stop
            offset="1"
            stop-color="color-mix(in oklab, var(--brand-l) 78%, var(--figure-ink))"
          />
        </linearGradient>
      </defs>
      <rect
        width="100"
        height="100"
        fill="color-mix(in oklab, var(--brand-l) 20%, var(--demo-stage))"
      />
      <ellipse cx="50" cy="111" rx="39" ry="32" fill={ink} />
      <g transform="rotate(-6 50 51)">
        {#if person.headwear === 'cap'}
          <ellipse cx="25" cy="37" rx="23" ry="5" fill={gear} transform="rotate(9 25 37)" />
        {/if}
        <ellipse cx="50" cy="49" rx="34" ry="36" fill={ink} />
        {#if person.headwear === 'headband'}
          <path d="M17 31Q49 37 83 31L86 43Q50 50 14 43Z" fill={gear} />
        {:else if person.headwear === 'cap' || person.headwear === 'beanie'}
          <path d="M15 39C15 -2 85 -2 85 39Q50 46 15 39" fill={gear} />
          {#if person.headwear === 'beanie'}
            <rect x="13" y="32" width="74" height="14" rx="5" fill={gear} />
            <circle cx="50" cy="10" r="7" fill={gear} />
          {:else}
            <path d="M41 42a10 9 0 0 1 20 0" fill="var(--figure-ink)" />
            <rect x="40" y="39" width="22" height="4" rx="2" fill={gear} />
          {/if}
        {:else if person.headwear === 'headphones'}
          <path d="M13 51C10 -4 90 -4 87 51" fill="none" stroke={gear} stroke-width="6" />
          {#each [9, 79] as left (left)}
            <rect x={left} y="39" width="12" height="27" rx="6" fill={gear} />
          {/each}
        {/if}
        {#each [-1, 1] as side (side)}
          <g transform="translate({50 + 13 * side} 56) scale({side} 1)" fill="var(--figure-eye)">
            {#if person.eyes === 'happy'}
              <path
                d="M-5 2Q0 -8 5 2"
                fill="none"
                stroke="var(--figure-eye)"
                stroke-width="4"
                stroke-linecap="round"
              />
            {:else if person.eyes === 'focused'}
              <path d="M-6 -1L5 -6Q6 6 0 6Q-5 6 -6 -1" />
            {:else}
              <ellipse
                rx={person.eyes === 'sleepy' ? 6 : 4}
                ry={person.eyes === 'sleepy' ? 2 : 7}
              />
            {/if}
          </g>
        {/each}
        {#if person.glasses}
          <path
            d="M26 56a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M52 56a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M48 55h4M19 53h7M74 53h7"
            fill="none"
            stroke="var(--brand-d)"
            stroke-width="2.8"
          />
        {/if}
      </g>
    </svg>
  </Avatar.Fallback>
</Avatar.Root>
