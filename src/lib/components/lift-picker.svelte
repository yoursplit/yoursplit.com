<script lang="ts">
  import { Combobox } from 'bits-ui';
  import PlusIcon from '@lucide/svelte/icons/plus';
  import { suggestions } from '#lib/exercises.ts';

  let {
    id,
    name = $bindable(),
    invalid,
    onfocus,
    onpick,
    onenter,
  }: {
    id: string;
    name: string;
    invalid: boolean;
    onfocus: () => void;
    onpick: (name: string) => void;
    onenter: (event: KeyboardEvent) => void;
  } = $props();

  let open = $state(false);
  let viewport = $state<HTMLElement | null>(null);
  const matches = $derived(suggestions(name));
  const custom = $derived(name.trim() && !matches.some((match) => match === name.trim()));
</script>

<Combobox.Root
  type="single"
  bind:open
  inputValue={name}
  value={name}
  allowDeselect={false}
  onValueChange={onpick}
>
  <Combobox.Input
    id="lift-{id}"
    maxlength={60}
    placeholder="Find or name an exercise"
    autocomplete="off"
    autocapitalize="words"
    enterkeyhint="next"
    aria-invalid={invalid || undefined}
    aria-describedby={invalid ? `problem-${id}` : undefined}
    class="h-13 min-w-0 flex-1 scroll-my-28 bg-transparent text-base font-label tracking-[-0.01em] outline-none placeholder:text-faint-foreground md:text-sm"
    onfocus={() => {
      onfocus();
      open = !name;
    }}
    onclick={() => (open = true)}
    oninput={(event) => {
      name = event.currentTarget.value;
      viewport?.scrollTo(0, 0);
      open = true;
    }}
    onkeydown={(event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      if (open && matches.length) return;
      open = false;
      onenter(event);
    }}
  />
  <Combobox.Portal>
    <Combobox.Content
      align="start"
      sideOffset={2}
      collisionPadding={12}
      class="max-h-[min(17rem,var(--bits-combobox-content-available-height))] w-[min(22rem,calc(100vw-3rem))] rounded-xl bg-popover p-1.5 text-popover-foreground shadow-overlay"
    >
      <Combobox.Viewport bind:ref={viewport} class="overscroll-contain">
        <Combobox.Group>
          <Combobox.GroupHeading class="px-3 py-2 text-xs font-label text-muted-foreground">
            {matches.length ? 'Exercises' : 'Custom exercise'}
          </Combobox.GroupHeading>
          {#each matches as match (match)}
            <Combobox.Item
              value={match}
              class="flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-label data-highlighted:bg-accent"
            >
              {match}
            </Combobox.Item>
          {/each}
          {#if custom}
            <Combobox.Item
              value={name.trim()}
              label={name.trim()}
              class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 font-label data-highlighted:bg-accent"
            >
              <PlusIcon class="size-4 shrink-0" />
              <span class="truncate">Use “{name.trim()}”</span>
            </Combobox.Item>
          {/if}
        </Combobox.Group>
      </Combobox.Viewport>
    </Combobox.Content>
  </Combobox.Portal>
</Combobox.Root>
