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
	const material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false });
	const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), material);
	shadow.rotation.x = -Math.PI / 2;
	return shadow;
}

/** Loaded from the mounted player only. The camera fits the whole rep, so it never tracks the weight. */
export function createViewer(canvas: HTMLCanvasElement, name: ExerciseName | Pose, character: Character) {
	const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
	const scene = new T.Scene();
	const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
	const makeModel = (look: Character) => new Model(look, getComputedStyle(canvas).getPropertyValue('--brand-l').trim());
	let model = makeModel(character);
	const shadow = floorShadow();
	scene.add(model.group, shadow, new T.HemisphereLight(0xf1f5ff, 0xd4d1cd, 1.48));
	for (const [a, b, c, power, color] of [[-2, 4, 3, 2.12, 0xfff8f1], [2, 2, -2, 2.8, 0xe3ebff], [-3, 1, -2, 0.6, 0xffffff]]) {
		const light = new T.DirectionalLight(color, power);
		light.position.set(a, b, c);
		scene.add(light);
	}

	function position(time: number) {
		model.reset();
		if (name === 'preview' || name === 'rest' || name === 'celebrate') pose(model, name, time);
		else move(model, name, time);
	}

	const bounds = new T.Box3();
	for (let i = 0; i < 8; i++) {
		position(i / 8);
		bounds.expandByObject(model.group, true);
	}
	const center = bounds.getCenter(v());
	const size = bounds.getSize(v());
	const elevation = /Bench Press|Incline .*Press|Incline Curl|Skull Crusher|Fly|Dead Bug|Crunch|Flutter|Hollow|Superman|Twist|Pullover/.test(name) ? 2.6 : 1.19;
	// At a low angle the far end of a bench or treadmill also projects above the center.
	// Fit the projected diagonal at any rotation without zooming as the user drags.
	const diameter = Math.hypot(size.x, size.z);
	const projectedHeight = (6 * size.y + elevation * diameter) / Math.hypot(6, elevation);
	shadow.position.set(center.x, 0, center.z);
	shadow.scale.set(Math.max(1.24, size.x * 1.45), Math.max(1.07, size.z * 1.4), 1);
	let width = 0;
	let height = 0;
	return {
		dress(next: Character) {
			if (next === character) return;
			character = next;
			scene.remove(model.group);
			model.dispose();
			model = makeModel(next);
			scene.add(model.group);
		},
		draw(time: number, angle: number) {
			if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
				width = canvas.clientWidth;
				height = canvas.clientHeight;
				renderer.setSize(width, height, false);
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
			position(time);
			renderer.render(scene, camera);
		},
		dispose() {
			model.dispose();
			shadow.material.map?.dispose();
			shadow.material.dispose();
			shadow.geometry.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
