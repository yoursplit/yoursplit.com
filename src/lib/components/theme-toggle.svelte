<script lang="ts">
  import { toggleMode } from 'mode-watcher';
  import MoonIcon from '@lucide/svelte/icons/moon';
  import SunIcon from '@lucide/svelte/icons/sun';
  import { Button } from '#lib/components/ui/button/index.ts';

  // mode-watcher switches every transition off while the theme flips; the icons keep theirs
  // (`!` beats its `*` rule), so one shrinks and blurs away while the other grows in.
  const icon =
    'col-start-1 row-start-1 motion-safe:transition-[scale,opacity,filter]! motion-safe:duration-300! ease-out';
</script>

<Button variant="ghost" size="icon-sm" onclick={toggleMode} class="grid">
  <MoonIcon class="{icon} dark:scale-25 dark:opacity-0 dark:blur-[4px]" />
  <SunIcon
    class="{icon} scale-25 opacity-0 blur-[4px] dark:scale-100 dark:opacity-100 dark:blur-none"
  />
  <span class="sr-only">Toggle theme</span>
</Button>
