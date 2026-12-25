import { afterEach, expect, test, vi } from 'vitest';
import * as v from 'valibot';
import { measuredTargets } from './exercises.ts';
import {
  SplitSchema,
  emptyWeek,
  perSet,
  routineTarget,
  target,
  totalSets,
  type Exercise,
} from './split.ts';
import { Workout } from './workout.svelte.ts';

const plank: Exercise = { id: 'a', name: 'Plank', sets: 2, unit: 'sec', amount: 30 };
const run: Exercise = { id: 'b', name: 'Run', sets: 1, unit: 'km', amount: 2.5 };
const press: Exercise = { id: 'c', name: 'Press', sets: 4, reps: '6-8' };

function split(...exercises: unknown[]) {
  const days = emptyWeek();
  return { name: 'Mixed', days: [{ title: 'Training', exercises }, ...days.slice(1)] };
}

test('routine rows label counts without changing custom or measured targets', () => {
  expect(routineTarget(press)).toBe('4 sets · 6-8 reps');
  expect(routineTarget({ ...press, sets: 1, reps: '1' })).toBe('1 set · 1 rep');
  expect(routineTarget({ ...press, reps: '8–10' })).toBe('4 sets · 8–10 reps');
  for (const reps of ['AMRAP', '30s', '8 per side', '6 reps']) {
    expect(routineTarget({ ...press, reps })).toBe(`4 sets · ${reps}`);
  }
  expect(routineTarget(plank)).toBe('2 sets · 30 sec');
  expect(routineTarget(run)).toBe('1 set · 2.5 km');
});

test('catalog defaults are valid per-set targets for the editor', () => {
  for (const [name, defaults] of Object.entries(measuredTargets)) {
    const plan = split({ id: 'a', name, ...defaults });
    expect(v.parse(SplitSchema, plan)).toStrictEqual(plan);
  }
});

test('mixed targets survive saving and keep their set counts and units', () => {
  const input = split(press, plank, run, { ...run, id: 'd', sets: 4, unit: 'm', amount: 400 });
  const saved = v.parse(SplitSchema, input);
  expect(saved).toStrictEqual(input);
  expect(totalSets(saved.days[0])).toBe(11);
  expect(saved.days[0].exercises.map(target)).toStrictEqual([
    '4×6-8',
    '2×30 sec',
    '2.5 km',
    '4×400 m',
  ]);
  expect(perSet(plank)).toBe('30 sec');
  expect(target({ ...run, unit: 'mi', amount: 3.1 })).toBe('3.1 mi');
  for (const reps of ['AMRAP', '30s']) {
    const legacy = split({ ...press, reps });
    expect(v.parse(SplitSchema, legacy)).toStrictEqual(legacy);
  }
});

test('invalid amounts point to the editable field, and unknown units cannot fall back to reps', () => {
  for (const exercise of [plank, run]) {
    for (const amount of [undefined, '5', 0, -1, Infinity, NaN, 0.0001]) {
      const result = v.safeParse(SplitSchema, split({ ...exercise, amount }));
      expect(result.success).toBe(false);
      expect(v.getDotPath(result.issues![0])).toBe('days.0.exercises.0.amount');
    }
  }
  expect(v.is(SplitSchema, split({ ...plank, amount: 1.5 }))).toBe(false);
  expect(v.is(SplitSchema, split({ ...press, unit: 'laps' }))).toBe(false);
  expect(v.is(SplitSchema, split({ ...press, reps: '' }))).toBe(false);
});

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: storage.get.bind(storage),
  setItem: storage.set.bind(storage),
});

afterEach(() => {
  vi.useRealTimers();
});

test('a paused set survives reload and rest runs from the original deadline', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 1, 12) });
  const workout = new Workout('mixed', [plank, run]);
  workout.start();
  workout.toggleTimer();
  vi.advanceTimersByTime(10000);
  workout.toggleTimer();
  vi.advanceTimersByTime(60000);
  const resumed = new Workout('mixed', [run, plank]);
  expect(resumed.current).toBe(1);
  expect(resumed.doneSets).toBe(0);
  resumed.toggleTimer();
  vi.advanceTimersByTime(25000);
  const rested = new Workout('mixed', [run, plank]);
  expect(rested.doneSets).toBe(1);
  expect(rested.progress?.rest?.ends).toBe(Date.now() + 85000);
  rested.advance(Date.now() + 120000);
  expect(rested.progress?.rest).toBe(null);
  expect(rested.progress?.timer).toBeUndefined();
  expect(rested.doneSets).toBe(1);
});

test('switching exercise or editing the time cancels the old countdown', () => {
  const workout = new Workout('switch', [plank, run]);
  workout.start();
  workout.toggleTimer();
  workout.pick(1);
  workout.toggleTimer();
  expect(workout.progress?.timer).toBeUndefined();
  workout.pick(0);
  workout.toggleTimer();
  const edited = new Workout('switch', [{ ...plank, amount: 40 }, run]);
  edited.advance(Date.now() + 60000);
  expect(edited.doneSets).toBe(0);
});

test('sleeping through a final timed set stops elapsed time at zero on the countdown', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 1, 12) });
  const walk: Exercise = { id: 'walk', name: 'Walk', sets: 1, unit: 'min', amount: 20 };
  const workout = new Workout('final', [walk]);
  workout.start();
  workout.toggleTimer();
  const deadline = Date.now() + 1200000;
  vi.advanceTimersByTime(1800000);
  const finished = new Workout('final', [walk]);
  expect(finished.progress?.finished).toBe(deadline);
  expect(finished.progress?.rest).toBe(null);
  expect(finished.allDone).toBe(true);
});
