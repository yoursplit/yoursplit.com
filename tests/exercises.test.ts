import assert from 'node:assert/strict';
import test from 'node:test';
import { exerciseName, exercises, suggestions } from '../src/lib/exercises.ts';
import { details } from '../src/lib/demo/details.ts';
import { Model } from '../src/lib/demo/model.ts';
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
