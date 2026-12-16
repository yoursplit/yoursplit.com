import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { exerciseName, exercises, suggestions } from '../src/lib/exercises.ts';
import { details } from '../src/lib/demo/details.ts';
import { Model, type Point } from '../src/lib/demo/model.ts';
import { move } from '../src/lib/demo/move.ts';

test('search suggests partial matches but only a complete name opens a demo', () => {
	assert.equal(suggestions('squ')[0], 'Squat');
	assert.equal(exerciseName('squ'), undefined);
	assert.equal(exerciseName('Pause squat'), undefined);
	assert.equal(exerciseName(' Push UP '), 'Push-up');
	assert.equal(exerciseName("Farmer's carry"), 'Farmer’s Carry');
	assert.equal(new Set(exercises).size, exercises.length);
	for (const name of exercises) {
		assert.equal(exerciseName(name), name);
		assert.ok(details[name]);
	}
});

test('every movement animates, reuses the same meshes and loops without a jump', () => {
	for (const name of exercises) {
		const model = new Model();
		function frame(time: number) {
			model.reset();
			move(model, name, time);
			model.group.updateMatrixWorld();
			return model.group.children.flatMap((mesh) => mesh.matrixWorld.toArray());
		}

		const start = frame(0);
		let moved = false;
		let previous = start;
		for (let i = 1; i <= 64; i++) {
			const current = frame(i / 64);
			assert.equal(current.length, start.length, name);
			assert.ok(current.every(Number.isFinite), name);
			// Each matrix's final column is the part's position in metres.
			for (let j = 12; j < current.length; j += 16) {
				for (const axis of [j, j + 1, j + 2]) {
					assert.ok(Math.abs(current[axis] - previous[axis]) < 0.24, name);
					if (Math.abs(current[axis] - start[axis]) > 0.001) moved = true;
				}
			}
			previous = current;
		}
		assert.ok(moved, name);
		assert.ok(start.every((value, i) => Math.abs(value - previous[i]) < 1e-6), name);
		model.dispose();
	}
});

test('the front rack stays high, row elbows clear the ribs and presses stack at the bottom', () => {
	for (const name of exercises) {
		const model = new Model();
		const overhead = name.includes('Shoulder Press') || name === 'Overhead Press';
		model.arm = (shoulder, elbow, hand) => {
			if (name === 'Front Squat') {
				assert.ok(elbow.y >= shoulder.y && elbow.z > hand.z, name);
			}
			if (['Cable Row', 'Barbell Row', 'Pendlay Row', 'T-Bar Row'].includes(name)) {
				assert.ok(Math.abs(elbow.x) > 0.22, name);
			}
			if (name.includes('Bench Press') || name === 'Incline Press' || name === 'Incline Dumbbell Press' || overhead) {
				assert.ok(Math.hypot(hand.x - elbow.x, hand.z - elbow.z) < 0.025, name);
			}
		};
		move(model, name, overhead ? 0 : 0.5);
		model.dispose();
	}
});

test('the bridge finishes in line and the rear knee stays in the stride plane', () => {
	const model = new Model();
	let hip: Point, knee: Point;
	model.leg = (root, joint, ankle) => {
		hip = root;
		knee = joint;
		assert.ok(Math.abs(joint.x - ankle.x) < 0.05);
	};
	for (const name of ['Lunge', 'Reverse Lunge', 'Split Squat', 'Bulgarian Split Squat', 'Walking Lunge'] as const) {
		model.reset();
		move(model, name, name === 'Walking Lunge' ? 0.25 : 0.5);
	}
	model.arm = (shoulder) => {
		const fraction = (hip.z - shoulder.z) / (knee.z - shoulder.z);
		assert.ok(Math.abs(hip.y - (shoulder.y + fraction * (knee.y - shoulder.y))) < 0.01);
	};
	model.reset();
	move(model, 'Glute Bridge', 0.5);
	model.dispose();
});

test('the head clears the fixed pull-up bar and the body stays above the floor', () => {
	for (const name of ['Chin-up', 'Pull-up', 'Glute Bridge', 'Dip'] as const) {
		const model = new Model();
		const bounds = new Box3();
		for (let i = 0; i <= 60; i++) {
			model.reset();
			move(model, name, i / 120);
			assert.ok(bounds.setFromObject(model.group, true).min.y >= -0.001, name);
			if (name === 'Pull-up' || name === 'Chin-up') {
				const head = model.group.getObjectByName('head')!;
				const bar = model.group.children[0];
				const distance = Math.hypot(head.position.y - bar.position.y, head.position.z - bar.position.z);
				assert.ok(distance > head.scale.y + bar.scale.x, name);
			}
		}
		model.dispose();
	}
});

test('floor pulls set the plates down and the swing delays the hip hinge', () => {
	for (const name of ['Deadlift', 'Sumo Deadlift', 'Trap Bar Deadlift', 'Pendlay Row'] as const) {
		const model = new Model();
		const heights: number[] = [];
		model.plate = (center, _axis, radius) => heights.push(center.y - radius);
		move(model, name, name === 'Pendlay Row' ? 0 : 0.5);
		assert.equal(heights.length, 2);
		assert.ok(heights.every((height) => Math.abs(height) < 0.002), name);
		model.dispose();
	}
	const model = new Model();
	model.torso = (_hip, up) => assert.ok(up.y > 0.98);
	move(model, 'Kettlebell Swing', 0.25);
	model.dispose();
});
