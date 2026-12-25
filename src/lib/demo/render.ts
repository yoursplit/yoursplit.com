import * as T from 'three';
import type { ExerciseName } from '../exercises.ts';
import { Model, v } from './model.ts';
import { move } from './move.ts';
import { pose, type Pose } from './pose.ts';
import type { Character } from '../character.ts';

function floorShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,0.3)');
  gradient.addColorStop(0.5, 'rgba(0,0,0,0.09)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

/** Loaded from the mounted player only. The camera fits the whole rep, so it never tracks the weight. */
export function createViewer(canvas: HTMLCanvasElement, character: Character) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  const makeModel = (look: Character) =>
    new Model(look, getComputedStyle(canvas).getPropertyValue('--brand-l').trim());
  let model = makeModel(character);
  const shadow = floorShadow();
  scene.add(model.group, shadow, new T.HemisphereLight(0xf1f5ff, 0xd4d1cd, 1.48));
  for (const [a, b, c, power, color] of [
    [-2, 4, 3, 2.12, 0xfff8f1],
    [2, 2, -2, 2.8, 0xe3ebff],
    [-3, 1, -2, 0.6, 0xffffff],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(a, b, c);
    scene.add(light);
  }

  function position(name: ExerciseName | Pose, time: number) {
    model.reset();
    if (name === 'preview' || name === 'rest' || name === 'celebrate') pose(model, name, time);
    else move(model, name, time);
  }

  // Mesh order is stable within one movement, but equipment and body parts differ across lifts.
  function frame(name: ExerciseName | Pose) {
    model.group.clear();
    const bounds = new T.Box3();
    const samples = 8;
    for (let i = 0; i < samples; i++) {
      position(name, i / samples);
      bounds.expandByObject(model.group, true);
    }
    const center = bounds.getCenter(v());
    const size = bounds.getSize(v());
    const elevation =
      /Bench Press|Incline .*Press|Incline Curl|Skull Crusher|Fly|Dead Bug|Crunch|Flutter|Hollow|Superman|Twist|Pullover/.test(
        name,
      )
        ? 2.6
        : 1.19;
    // Fit the projected diagonal at any rotation without zooming as the user drags.
    const diameter = Math.hypot(size.x, size.z);
    const projectedHeight = (6 * size.y + elevation * diameter) / Math.hypot(6, elevation);
    shadow.position.set(center.x, 0, center.z);
    shadow.scale.set(Math.max(1.24, size.x * 1.45), Math.max(1.07, size.z * 1.4), 1);
    return { name, center, elevation, diameter, projectedHeight };
  }

  let view: ReturnType<typeof frame> | undefined;
  let width = 0;
  let height = 0;
  let pixelRatio = 0;
  return {
    dress(next: Character) {
      if (next === character) return;
      character = next;
      scene.remove(model.group);
      model.dispose();
      model = makeModel(next);
      scene.add(model.group);
      view = undefined;
    },
    draw(name: ExerciseName | Pose, time: number, angle: number, stillSize?: number) {
      if (view?.name !== name) view = frame(name);
      const { center, elevation, diameter, projectedHeight } = view;
      // Fit the still to the same bounds as the player. CSS object-contain
      // can then reproduce the camera framing at any dialog aspect ratio.
      const scale = stillSize ? stillSize / Math.max(diameter, projectedHeight) : 0;
      const w = stillSize ? Math.round(diameter * scale) : canvas.clientWidth;
      const h = stillSize ? Math.round(projectedHeight * scale) : canvas.clientHeight;
      const dpr = stillSize ? 1 : Math.min(2, window.devicePixelRatio);
      if (width !== w || height !== h || pixelRatio !== dpr) {
        width = w;
        height = h;
        pixelRatio = dpr;
        renderer.setDrawingBufferSize(width, height, pixelRatio);
      }
      if (!height || !width) return;
      const aspect = width / height;
      const distance = Math.max(projectedHeight, diameter / aspect) * 0.54;
      camera.top = distance;
      camera.bottom = -distance;
      camera.right = distance * aspect;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      camera.position.set(6 * Math.sin(angle), elevation, 6 * Math.cos(angle)).add(center);
      camera.lookAt(center);
      position(name, time);
      renderer.render(scene, camera);
    },
    dispose() {
      model.dispose();
      shadow.material.map?.dispose();
      shadow.material.dispose();
      shadow.geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
