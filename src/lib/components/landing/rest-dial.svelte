<!--
	The workout's rest dial, running while it is on screen: the arc drains, +15s rolls the clock
	back, Skip ends the rest. At zero it pops once, waits, and starts again.
-->
<script lang="ts">
	import { Spring, prefersReducedMotion } from 'svelte/motion';
	import { Button } from '#lib/components/ui/button/index.ts';
	import Dial from './dial.svelte';

	const REST = 90;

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
			{ threshold: 0.4 }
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
		aria-label="Rest, {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left"
		class="w-[min(100%-48px,280px)] md:w-[min(100%,400px)]"
		style:scale={scale.current}
		{@attach run}
	>
		<Dial {left} {total} heat instant={!rolling} class="text-[80px] md:text-[128px]" />
	</div>
	<div class="flex gap-2">
		<Button variant="secondary" size="lg" class="min-w-26" onclick={add}>+15s</Button>
		<Button size="lg" class="min-w-26" onclick={skip}>Skip</Button>
	</div>
</div>
