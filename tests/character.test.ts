import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { classic, EYES, HEADWEAR, SHOES } from '../src/lib/character.ts';
import { Model } from '../src/lib/demo/model.ts';
import { move } from '../src/lib/demo/move.ts';
import { pose } from '../src/lib/demo/pose.ts';

test('dressing the figure keeps the same exercise motion and reuses its parts', () => {
	const original = new Model();
	const times = [0, 0.25, 0.5, 0.963, 1];
	const heads = times.map((time) => {
		original.reset();
		move(original, 'Squat', time);
		return original.group.getObjectByName('head')!.position.clone();
	});
	original.dispose();

	for (const headwear of HEADWEAR) {
		for (const eyes of EYES) {
			const model = new Model({ ...classic, headwear, eyes, glasses: true, wristbands: true });
			let count = 0;
			for (const [index, time] of times.entries()) {
				model.reset();
				move(model, 'Squat', time);
				count ||= model.group.children.length;
				assert.equal(model.group.children.length, count);
				assert.deepEqual(model.group.getObjectByName('head')!.position, heads[index]);
			}
			model.dispose();
		}
	}
});

test('rest stays grounded and the victory jump lands on both feet in every shoe style', () => {
	for (const shoes of SHOES) {
		for (const name of ['rest', 'preview', 'celebrate'] as const) {
			const model = new Model({ ...classic, shoes, headwear: 'headphones' });
			const bounds = new Box3();
			for (const time of [0, 0.12, 0.42, 0.75, 1]) {
				model.reset();
				pose(model, name, time);
				const bottom = bounds.setFromObject(model.group, true).min.y;
				const airborne = name === 'celebrate' && time === 0.42;
				assert.ok(airborne ? bottom > 0.19 : Math.abs(bottom) < 0.005, name);
			}
			model.dispose();
		}
	}
});
