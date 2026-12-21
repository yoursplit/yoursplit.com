import assert from 'node:assert/strict';
import test from 'node:test';
import * as v from 'valibot';
import { measuredTargets } from '../src/lib/exercises.ts';
import { SplitSchema, emptyWeek, perSet, routineTarget, target, totalSets, type Exercise } from '../src/lib/split.ts';
import { Workout } from '../src/lib/workout.svelte.ts';

const plank: Exercise = { id: 'a', name: 'Plank', sets: 2, unit: 'sec', amount: 30 };
const run: Exercise = { id: 'b', name: 'Run', sets: 1, unit: 'km', amount: 2.5 };
const press: Exercise = { id: 'c', name: 'Press', sets: 4, reps: '6-8' };

function split(...exercises: unknown[]) {
	const days = emptyWeek();
	return { name: 'Mixed', days: [{ title: 'Training', exercises }, ...days.slice(1)] };
}

test('routine rows label counts without changing custom or measured targets', () => {
	assert.equal(routineTarget(press), '4 sets · 6-8 reps');
	assert.equal(routineTarget({ ...press, sets: 1, reps: '1' }), '1 set · 1 rep');
	assert.equal(routineTarget({ ...press, reps: '8–10' }), '4 sets · 8–10 reps');
	for (const reps of ['AMRAP', '30s', '8 per side', '6 reps']) {
		assert.equal(routineTarget({ ...press, reps }), `4 sets · ${reps}`);
	}
	assert.equal(routineTarget(plank), '2 sets · 30 sec');
	assert.equal(routineTarget(run), '1 set · 2.5 km');
});

test('catalog defaults are valid per-set targets for the editor', () => {
	for (const [name, defaults] of Object.entries(measuredTargets)) {
		const plan = split({ id: 'a', name, ...defaults });
		assert.deepEqual(v.parse(SplitSchema, plan), plan);
	}
});

test('mixed targets survive saving and keep their set counts and units', () => {
	const input = split(press, plank, run, { ...run, id: 'd', sets: 4, unit: 'm', amount: 400 });
	const saved = v.parse(SplitSchema, input);
	assert.deepEqual(saved, input);
	assert.equal(totalSets(saved.days[0]), 11);
	assert.deepEqual(saved.days[0].exercises.map(target), ['4×6-8', '2×30 sec', '2.5 km', '4×400 m']);
	assert.equal(perSet(plank), '30 sec');
	assert.equal(target({ ...run, unit: 'mi', amount: 3.1 }), '3.1 mi');
	for (const reps of ['AMRAP', '30s']) {
		const legacy = split({ ...press, reps });
		assert.deepEqual(v.parse(SplitSchema, legacy), legacy);
	}
});

test('invalid amounts point to the editable field, and unknown units cannot fall back to reps', () => {
	for (const exercise of [plank, run]) {
		for (const amount of [undefined, '5', 0, -1, Infinity, NaN, 0.0001]) {
			const result = v.safeParse(SplitSchema, split({ ...exercise, amount }));
			assert.equal(result.success, false);
			assert.equal(v.getDotPath(result.issues[0]), 'days.0.exercises.0.amount');
		}
	}
	assert.equal(v.is(SplitSchema, split({ ...plank, amount: 1.5 })), false);
	assert.equal(v.is(SplitSchema, split({ ...press, unit: 'laps' })), false);
	assert.equal(v.is(SplitSchema, split({ ...press, reps: '' })), false);
});

// Run the workout logic in Node without a reactive UI or browser storage.
Object.assign(globalThis, { $state: (value: unknown) => value });
const storage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
	value: { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) }
});

test('a paused set survives reload and rest runs from the original deadline', (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 0, 1, 12) });
	const workout = new Workout('mixed', [plank, run]);
	workout.start();
	workout.toggleTimer();
	t.mock.timers.tick(10000);
	workout.toggleTimer();
	t.mock.timers.tick(60000);
	const resumed = new Workout('mixed', [run, plank]);
	assert.equal(resumed.current, 1);
	assert.equal(resumed.doneSets, 0);
	resumed.toggleTimer();
	t.mock.timers.tick(25000);
	const rested = new Workout('mixed', [run, plank]);
	assert.equal(rested.doneSets, 1);
	assert.equal(rested.progress?.rest?.ends, Date.now() + 85000);
	rested.advance(Date.now() + 120000);
	assert.equal(rested.progress?.rest, null);
	assert.equal(rested.progress?.timer, undefined);
	assert.equal(rested.doneSets, 1);
});

test('switching exercise or editing the time cancels the old countdown', () => {
	const workout = new Workout('switch', [plank, run]);
	workout.start();
	workout.toggleTimer();
	workout.pick(1);
	workout.toggleTimer();
	assert.equal(workout.progress?.timer, undefined);
	workout.pick(0);
	workout.toggleTimer();
	const edited = new Workout('switch', [{ ...plank, amount: 40 }, run]);
	edited.advance(Date.now() + 60000);
	assert.equal(edited.doneSets, 0);
});

test('sleeping through a final timed set stops elapsed time at zero on the countdown', (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 0, 1, 12) });
	const walk: Exercise = { id: 'walk', name: 'Walk', sets: 1, unit: 'min', amount: 20 };
	const workout = new Workout('final', [walk]);
	workout.start();
	workout.toggleTimer();
	const deadline = Date.now() + 1200000;
	t.mock.timers.tick(1800000);
	const finished = new Workout('final', [walk]);
	assert.equal(finished.progress?.finished, deadline);
	assert.equal(finished.progress?.rest, null);
	assert.equal(finished.allDone, true);
});
