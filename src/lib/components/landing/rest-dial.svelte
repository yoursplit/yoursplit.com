<!--
	The workout's rest dial, running while it is on screen: the arc drains, +15s rolls the clock
	back, Skip ends the rest. At zero it pops once, waits, and starts again.
-->
<script lang="ts">
  import { Spring, prefersReducedMotion } from 'svelte/motion';
  import { REST, clock } from '#lib/workout.svelte.ts';
  import Dial from '#lib/components/dial.svelte';
  import DialNumber from '#lib/components/dial-number.svelte';
  import { Button } from '#lib/components/ui/button/index.ts';

  let total = $state(REST);
  let left = $state(REST - 19);
  let rolling = $state(false);
  let restart: ReturnType<typeof setTimeout>;
  const scale = new Spring(1, { stiffness: 0.2, damping: 0.35 });

  function tick() {
    if (left === 0) return;
    left -= 1;
    if (left === 0) end();
  }

  function end() {
    if (!prefersReducedMotion.current) {
      scale.set(1.05, { instant: true });
      scale.target = 1;
    }
    restart = setTimeout(() => (left = total = REST), 2400);
  }

  function add() {
    clearTimeout(restart);
    total = Math.max(total, left + 15);
    left += 15;
    rolling = true;
    setTimeout(() => (rolling = false), 450);
  }

  function skip() {
    if (left === 0) return;
    left = 0;
    end();
  }

  // counts only while most of the dial is in view
  function run(node: HTMLElement) {
    let timer: ReturnType<typeof setInterval>;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry.isIntersecting) timer = setInterval(tick, 1000);
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      clearInterval(timer);
      clearTimeout(restart);
    };
  }
</script>

<div class="grid justify-items-center gap-14 md:gap-10">
  <div
    role="timer"
    aria-label="Rest, {clock(left)} left"
    class="w-[min(100%-48px,280px)] md:w-[min(100%,400px)]"
    style:scale={scale.current}
    {@attach run}
  >
    <Dial fraction={Math.min(1, left / total)} arc="heat" class="text-[80px] md:text-[128px]">
      <DialNumber value={clock(left)} instant={!rolling} />
      <!-- the next set's reps, as the workout shows them -->
      <span
        class="inline-flex h-11 items-center rounded-full bg-muted px-4.5 text-xl leading-none font-semibold tracking-[-0.03em]"
      >
        × 8
      </span>
    </Dial>
  </div>
  <div class="flex gap-2">
    <Button variant="secondary" size="lg" class="min-w-26" onclick={add}>+15s</Button>
    <Button size="lg" class="min-w-26" onclick={skip}>Skip</Button>
  </div>
</div>
