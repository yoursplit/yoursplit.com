<!--
	Behind the hero card, the same split at the gym: an Android phone on the live workout, resting
	between sets, its dial draining in real time. It is always the dark theme, in both themes; the card
	in front hides most of it, so the hero reads as one object with depth.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { REST, clock } from '#lib/workout.svelte.ts';
  import Dial from '#lib/components/dial.svelte';
  import DialNumber from '#lib/components/dial-number.svelte';

  let left = $state(72);

  // it ticks only where the phone is drawn (lg), and holds still for reduced motion
  onMount(() => {
    if (!matchMedia('(width >= 62.5rem) and (prefers-reduced-motion: no-preference)').matches)
      return;
    const timer = setInterval(() => (left = left > 1 ? left - 1 : REST), 1000);
    return () => clearInterval(timer);
  });
</script>

<div
  class="phone dark absolute top-0 left-[292px] hidden h-[556px] w-[272px] rounded-[34px] p-[5px] text-foreground lg:block"
  aria-hidden="true"
>
  <div
    class="screen relative grid h-full content-start justify-items-center gap-[18px] overflow-hidden rounded-[29px] bg-background px-[22px] pt-[42px]"
  >
    <i class="camera absolute top-3 left-1/2 size-[11px] -translate-x-1/2 rounded-full"></i>
    <!-- the session's six lifts, two done -->
    <div class="flex w-full gap-1.5">
      {#each { length: 6 }, i}
        <i class={['h-1 flex-1 rounded-full', i < 2 ? 'bg-foreground' : 'bg-foreground/14']}></i>
      {/each}
    </div>
    <Dial fraction={left / REST} arc="ink" class="w-[196px] text-[48px]">
      <DialNumber value={clock(left)} instant />
    </Dial>
  </div>
</div>

<style>
  /* a flat metal frame, an even bezel, and the volume and power keys on the right edge */
  .phone {
    background: linear-gradient(to right, #3a3a3d, #232325 6%, #1d1d1f 50%, #232325 94%, #3a3a3d);
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 50%),
      inset 0 0 0 1px rgb(255 255 255 / 10%),
      inset 0 1px 0 rgb(255 255 255 / 18%),
      0 2px 4px rgb(0 0 0 / 6%),
      0 24px 48px -16px rgb(0 0 0 / 28%);
  }
  .phone::before,
  .phone::after {
    content: '';
    position: absolute;
    right: -3px;
    width: 3px;
    border-radius: 0 2px 2px 0;
    background: linear-gradient(to right, #1d1d1f, #3a3a3d);
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 35%),
      inset 0 1px 0 rgb(255 255 255 / 14%);
  }
  .phone::before {
    top: 104px;
    height: 58px;
  }
  .phone::after {
    top: 178px;
    height: 34px;
  }
  .screen {
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 8%);
  }
  /* the hole-punch camera */
  .camera {
    background: radial-gradient(circle at 36% 32%, #2b2f3a 0 16%, #05060a 38%);
    box-shadow:
      0 0 0 1.5px #000,
      0 0 0 2.5px rgb(255 255 255 / 7%);
  }
  /* on a black page the phone is lifted a step and drawn by a light ring and a lit top edge */
  :global(html.dark) .phone {
    background: #1c1c1e;
    box-shadow:
      0 0 0 1px rgb(255 255 255 / 12%),
      inset 0 0 0 1px rgb(255 255 255 / 10%),
      inset 0 1px 0 rgb(255 255 255 / 8%),
      0 24px 48px -12px rgb(0 0 0 / 80%);
  }
  :global(html.dark) .screen {
    background: #131313;
    box-shadow:
      inset 0 0 0 1px rgb(255 255 255 / 10%),
      inset 0 1px 0 rgb(255 255 255 / 8%);
  }
</style>
