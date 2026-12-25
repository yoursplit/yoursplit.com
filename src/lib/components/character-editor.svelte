<script lang="ts">
  import { RadioGroup, ToggleGroup } from 'bits-ui';
  import { toast } from 'svelte-sonner';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Check from '@lucide/svelte/icons/check';
  import { saveCharacter } from '#lib/account.remote.ts';
  import { EYES, HEADWEAR, SHOES, type Character } from '#lib/character.ts';
  import type { Accent } from '#lib/accents.ts';
  import AccentSwatches from './accent-swatches.svelte';
  import CharacterPlayer from './character-player.svelte';
  import { Button } from './ui/button/index.ts';

  let { me }: { me: Character } = $props();
  let edits = $state<Partial<Character>>({});
  const preview = $derived({ ...me, ...edits });
  const changed = $derived(
    Object.entries(edits).some(([key, value]) => me[key as keyof Character] !== value),
  );
  const features = ['headwear', 'eyes', 'shoes'] as const;
  const choices = { headwear: HEADWEAR, eyes: EYES, shoes: SHOES };
  const accessories = ['glasses', 'wristbands'] as const;

  function cycle(key: keyof typeof choices, step: number) {
    const options: readonly string[] = choices[key];
    const index = options.indexOf(preview[key]);
    edits = { ...edits, [key]: options[(index + step + options.length) % options.length] };
  }

  async function save() {
    try {
      await saveCharacter(preview);
      document.documentElement.dataset.accent = preview.accent;
      edits = {};
      toast.success('Character saved');
    } catch {
      toast.error('Couldn’t save your character. Try again.');
    }
  }
</script>

<section
  id="character"
  aria-labelledby="character-title"
  class="grid scroll-mt-20 gap-5 rounded-card bg-card p-5 shadow-card md:p-8"
>
  <div class="flex items-center justify-between gap-3">
    <h2 id="character-title" class="text-xl font-semibold tracking-[-0.03em]">Character</h2>
    <Button size="sm" disabled={!changed || !!saveCharacter.pending} onclick={save}>
      {saveCharacter.pending ? 'Saving…' : 'Save character'}
    </Button>
  </div>
  <div inert={!!saveCharacter.pending} class="grid gap-4 sm:grid-cols-[2fr_3fr] sm:gap-6">
    <div class="relative h-48 rounded-2xl bg-(--demo-stage) shadow-well sm:h-auto">
      <CharacterPlayer pose="preview" {preview} />
    </div>
    <div class="grid gap-2">
      {#each features as key (key)}
        <div class="flex items-center justify-between gap-1">
          <span class="text-sm font-label capitalize">{key}</span>
          <div class="flex items-center rounded-full bg-muted shadow-well">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous {key}"
              onclick={() => cycle(key, -1)}
            >
              <ChevronLeft />
            </Button>
            <span class="w-23 text-center text-sm capitalize" aria-live="polite">
              {preview[key]}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next {key}"
              onclick={() => cycle(key, 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      {/each}
      <ToggleGroup.Root
        type="multiple"
        aria-label="Accessories"
        value={accessories.filter((key) => preview[key])}
        onValueChange={(value) => {
          for (const key of accessories) edits[key] = value.includes(key);
        }}
        class="mt-2 flex gap-2"
      >
        {#each accessories as key (key)}
          <ToggleGroup.Item
            value={key}
            class="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-label capitalize ring-1 ring-border hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {#if preview[key]}<Check class="size-4" />{/if}
            {key}
          </ToggleGroup.Item>
        {/each}
      </ToggleGroup.Root>
    </div>
  </div>
  <div
    inert={!!saveCharacter.pending}
    class="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t pt-5"
  >
    <h3 id="accent" class="text-sm font-label">Character and app colour</h3>
    <RadioGroup.Root
      value={preview.accent}
      onValueChange={(next) => (edits.accent = next as Accent)}
      orientation="horizontal"
      aria-labelledby="accent"
      class="w-70 max-w-full py-1 pointer-coarse:w-86"
    >
      <AccentSwatches value={preview.accent}>
        {#snippet item(id, props)}
          <RadioGroup.Item value={id} {...props} />
        {/snippet}
      </AccentSwatches>
    </RadioGroup.Root>
  </div>
</section>
