<script module lang="ts">
  import { createContext } from 'svelte';
  import { startAngle, startTime } from '#lib/demo/details.ts';
  import type { Character } from '#lib/character.ts';
  import type { Pose } from '#lib/demo/pose.ts';
  import type { createViewer } from '#lib/demo/render.ts';
  import type { ExerciseName } from '#lib/exercises.ts';

  type Thumbnail = ExerciseName | 'rest';
  type Viewer = ReturnType<typeof createViewer>;
  type Loan = { canvas: HTMLCanvasElement; viewer: Viewer; release: () => void };
  const [getRoutineViewer, setRoutineViewer, hasRoutineViewer] =
    createContext<() => Loan | undefined>();
  export { setRoutineViewer };

  /** One WebGL canvas per routine. Each visible row gets a static copy of its pose. */
  export function createThumbnails(character: Character, onfail: () => void) {
    const targets = new Map<HTMLCanvasElement, Thumbnail>();
    const pending = new Set<HTMLCanvasElement>();
    const nearby = new Map<HTMLCanvasElement, Thumbnail>();
    const cache = new Map<Thumbnail, HTMLCanvasElement>();
    let observer: IntersectionObserver | undefined;
    let borrow: (() => Loan | undefined) | undefined;

    // Keep nearby poses and a small working set for repeated exercises.
    // A long week can contain up to 140 rows.
    function trim() {
      if (cache.size <= 10) return;
      const keep = new Set(nearby.values());
      for (const name of cache.keys()) {
        if (!keep.has(name)) cache.delete(name);
        if (cache.size <= 10) break;
      }
    }

    function mount(host: HTMLElement) {
      const source = document.createElement('canvas');
      source.hidden = true;
      source.dataset.accent = character.accent;
      host.append(source);
      let viewer: Viewer | undefined;
      let inUse = false;
      let frame = 0;
      let closed = false;

      function stop() {
        closed = true;
        cancelAnimationFrame(frame);
        observer?.disconnect();
        observer = undefined;
      }

      function fail() {
        if (closed) return;
        stop();
        onfail();
      }

      // Load Three only when a catalog exercise or rest pose comes into view.
      async function draw() {
        if (closed || inUse || !pending.size) {
          frame = 0;
          return;
        }
        if (!viewer) {
          try {
            const { createViewer } = await import('#lib/demo/render.ts');
            if (closed) return;
            viewer = createViewer(source, character);
          } catch {
            fail();
            return;
          }
        }
        frame = 0;
        for (const canvas of pending) {
          pending.delete(canvas);
          const name = targets.get(canvas);
          if (!name) continue;
          let still = cache.get(name);
          if (!still) {
            // Match the 25rem desktop stage and the player's 2x density cap.
            const size =
              name === 'rest' ? 112 : Math.ceil(400 * Math.min(2, window.devicePixelRatio));
            viewer.draw(name, startTime(name), startAngle(name), size);
            still = document.createElement('canvas');
            still.width = source.width;
            still.height = source.height;
            still.getContext('2d')!.drawImage(source, 0, 0);
            cache.set(name, still);
            trim();
          }
          const scale = 112 / Math.max(still.width, still.height);
          canvas.width = Math.round(still.width * scale);
          canvas.height = Math.round(still.height * scale);
          canvas.getContext('2d')!.drawImage(still, 0, 0, canvas.width, canvas.height);
          canvas.dataset.ready = '';
          if (pending.size) frame = requestAnimationFrame(draw);
          break;
        }
      }

      // The dialog can use the already compiled shaders and model. Resume
      // queued thumbnails only after it returns the canvas.
      borrow = () => {
        if (!viewer || closed || inUse) return;
        inUse = true;
        source.hidden = false;
        return {
          canvas: source,
          viewer,
          release() {
            inUse = false;
            if (closed) return;
            source.hidden = true;
            if (source.isConnected && host.isConnected) host.moveBefore(source, null);
            else host.append(source);
            if (!frame && pending.size) frame = requestAnimationFrame(draw);
          },
        };
      };
      source.addEventListener('webglcontextlost', fail);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const canvas = entry.target as HTMLCanvasElement;
            const name = targets.get(canvas);
            if (entry.isIntersecting && name) {
              nearby.set(canvas, name);
              if (!canvas.hasAttribute('data-ready') || !cache.has(name)) pending.add(canvas);
            } else {
              nearby.delete(canvas);
              pending.delete(canvas);
            }
          }
          trim();
          if (!frame && pending.size) frame = requestAnimationFrame(draw);
        },
        { rootMargin: '160px' },
      );
      for (const canvas of targets.keys()) observer.observe(canvas);
      return () => {
        stop();
        borrow = undefined;
        source.removeEventListener('webglcontextlost', fail);
        viewer?.dispose();
        source.remove();
      };
    }

    function show(name: Thumbnail) {
      return (canvas: HTMLCanvasElement) => {
        targets.set(canvas, name);
        observer?.observe(canvas);
        return () => {
          observer?.unobserve(canvas);
          targets.delete(canvas);
          pending.delete(canvas);
          nearby.delete(canvas);
          trim();
          if (canvas.hasAttribute('data-ready')) {
            canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
          }
          delete canvas.dataset.ready;
        };
      };
    }

    return {
      mount,
      show,
      borrow: () => borrow?.(),
      poster: (name: ExerciseName) => cache.get(name),
    };
  }
</script>

<script lang="ts">
  import { getMe } from '#lib/account.remote.ts';
  import { classic } from '#lib/character.ts';

  let {
    name,
    time,
    angle = $bindable(),
    preview,
    onready,
    onfail,
  }: {
    name: ExerciseName | Pose;
    time: number;
    angle: number;
    preview?: Character;
    onready: () => void;
    onfail: () => void;
  } = $props();

  const me = getMe();
  const character = $derived(preview ?? me.current ?? classic);
  const interactive = $derived(name !== 'rest' && name !== 'celebrate');
  const borrow = hasRoutineViewer() ? getRoutineViewer() : undefined;
  let viewer = $state.raw<Viewer>();
  let start = 0;

  function mount(host: HTMLDivElement) {
    // Reparenting a live WebGL canvas with append can leave a blank
    // surface in WebKit. Only share it with a state-preserving move.
    const shared = interactive && typeof host.moveBefore === 'function' ? borrow?.() : undefined;
    const canvas = shared?.canvas ?? document.createElement('canvas');
    canvas.className = 'size-full';
    if (shared) host.moveBefore(canvas, null);
    else host.append(canvas);
    let closed = false;
    const lost = () => onfail();
    canvas.addEventListener('webglcontextlost', lost);
    // The first resize delivers the initial size. Draw that frame once,
    // through the same effect as playback and rotation.
    const resize = new ResizeObserver(() => {
      if (closed) return;
      if (viewer) viewer.draw(name, time, angle);
      else if (current) {
        viewer = current;
        onready();
      }
    });
    let current = shared?.viewer;
    if (current) resize.observe(canvas);
    else {
      import('#lib/demo/render.ts')
        .then(({ createViewer }) => {
          if (closed) return;
          current = createViewer(canvas, character);
          resize.observe(canvas);
        })
        .catch(() => {
          if (!closed) onfail();
        });
    }
    return () => {
      closed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      resize.disconnect();
      if (shared) shared.release();
      else {
        current?.dispose();
        canvas.remove();
      }
      viewer = undefined;
    };
  }

  $effect(() => {
    viewer?.dress(character);
    viewer?.draw(name, time, angle);
  });
</script>

<div
  {@attach mount}
  data-accent={character.accent}
  role="img"
  aria-hidden={!interactive}
  aria-label={
    interactive
      ? preview
        ? 'Your character. Drag horizontally to rotate.'
        : `${name} demonstration. Drag horizontally to rotate.`
      : undefined
  }
  class={[
    'absolute inset-0 size-full',
    interactive && 'cursor-grab touch-pan-y active:cursor-grabbing',
  ]}
  onpointerdown={(event) => {
    if (!interactive) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start = angle - event.clientX / 80;
  }}
  onpointermove={(event) => {
    if (interactive && event.currentTarget.hasPointerCapture(event.pointerId))
      angle = start + event.clientX / 80;
  }}
></div>
