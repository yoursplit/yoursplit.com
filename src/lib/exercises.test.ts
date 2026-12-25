import { expect, test } from 'vitest';
import { Box3 } from 'three';
import { exerciseName, exercises, suggestions } from './exercises.ts';
import { cycleMs, details } from './demo/details.ts';
import { Model, type Point } from './demo/model.ts';
import { move } from './demo/move.ts';

test('search suggests partial matches but only a complete name opens a demo', () => {
  expect(suggestions('squ')[0]).toBe('Squat');
  expect(exerciseName('squ')).toBeUndefined();
  expect(exerciseName('Pause squat')).toBeUndefined();
  expect(exerciseName(' Push UP ')).toBe('Push-up');
  expect(exerciseName("Farmer's carry")).toBe('Farmer’s Carry');
  expect(suggestions('bike')[0]).toBe('Cycling');
  expect(suggestions('rower')[0]).toBe('Rowing Machine');
  expect(exerciseName('bike')).toBeUndefined();
  expect(exerciseName('Running intervals')).toBeUndefined();
  expect(new Set(exercises).size).toBe(exercises.length);
  for (const name of exercises) {
    expect(exerciseName(name)).toBe(name);
    expect(details[name]).toBeDefined();
  }
});

test('walking stays grounded while running has a flight phase and opposite arm swing', () => {
  for (const name of ['Walking', 'Running', 'Jogging', 'Sprinting'] as const) {
    const model = new Model();
    const feet: Point[] = [],
      hands: Point[] = [];
    let clearance = 0,
      airborne = false;
    model.leg = (_hip, _knee, ankle, toe) => {
      feet.push(ankle);
      const sole = ankle.y - 0.066 + Math.min(0.155 * toe.y, -0.023 * toe.y);
      expect(sole, name).toBeGreaterThanOrEqual(0);
      clearance = Math.min(clearance, sole);
    };
    model.arm = (_shoulder, _elbow, hand) => hands.push(hand);
    for (let i = 0; i < 80; i++) {
      clearance = Infinity;
      feet.length = hands.length = 0;
      model.reset();
      move(model, name, i / 80);
      if (clearance > 0.01) airborne = true;
      if (i % 40 === 0)
        expect((feet[0].z - feet[1].z) * (hands[0].z - hands[1].z), name).toBeLessThan(0);
    }
    expect(airborne, name).toBe(name !== 'Walking');
    model.dispose();
  }
  expect(cycleMs.Running!).toBeLessThan(cycleMs.Walking!);
});

test('the rope clears the head at the top and both shoes at the bottom', () => {
  const model = new Model();
  let rope = 0,
    sole = 0;
  model.cable = (_a, b) => {
    rope = b.y;
  };
  model.leg = (_hip, _knee, foot, toe) => {
    sole = foot.y + 0.155 * toe.y - 0.066;
  };
  move(model, 'Jump Rope', 0);
  expect(rope).toBeGreaterThan(model.group.getObjectByName('head')!.position.y + 0.148);
  model.reset();
  move(model, 'Jump Rope', 0.5);
  expect(rope > 0 && rope < sole).toBe(true);
  model.dispose();
});

test('the bike keeps both hands on the bars and the pedals opposite each other', () => {
  const model = new Model();
  const pedals: Point[] = [];
  model.arm = (_shoulder, _elbow, hand) => {
    expect(hand.z).toBe(0.627);
    expect(hand.y).toBe(1.129);
  };
  model.leg = (_hip, _knee, ankle, toe) => pedals.push(ankle.clone().addScaledVector(toe, 0.089));
  for (let i = 0; i < 32; i++) {
    model.reset();
    pedals.length = 0;
    move(model, 'Cycling', i / 32);
    const [left, right] = pedals;
    expect(Math.abs(Math.hypot(left.y - right.y, left.z - right.z) - 0.34)).toBeLessThan(0.001);
  }
  model.dispose();
});

test('both pullover plates clear the head through the entire arc', () => {
  const model = new Model();
  model.plate = (center, axis, radius, depth) => {
    const delta = model.group.getObjectByName('head')!.position.clone().sub(center);
    const along = Math.abs(delta.dot(axis));
    const radial = delta.cross(axis).length();
    const distance = Math.hypot(Math.max(0, along - depth / 2), Math.max(0, radial - radius));
    expect(distance).toBeGreaterThan(0.148);
  };
  for (let i = 0; i <= 64; i++) {
    model.reset();
    move(model, 'Dumbbell Pullover', i / 128);
  }
  model.dispose();
});

test('floor transitions keep limb lengths and supports throughout the loop', () => {
  for (const name of [
    'Burpee',
    'Bird Dog',
    'Pike Push-up',
    'Skater Jump',
    'Glute Kickback',
    'Russian Twist',
  ] as const) {
    const model = new Model();
    const hands: Point[] = [],
      feet: Point[] = [];
    model.arm = (shoulder, elbow, hand) => {
      expect(Math.abs(shoulder.distanceTo(elbow) - 0.301), name).toBeLessThan(0.004);
      expect(Math.abs(elbow.distanceTo(hand) - 0.323), name).toBeLessThan(0.004);
      expect(hand.y, name).toBeGreaterThanOrEqual(0.061);
      hands.push(hand);
    };
    model.leg = (hip, knee, ankle, toe) => {
      expect(Math.abs(hip.distanceTo(knee) - 0.45), name).toBeLessThan(0.004);
      expect(Math.abs(knee.distanceTo(ankle) - 0.43), name).toBeLessThan(0.004);
      expect(knee.y >= 0.079 && ankle.y + 0.155 * toe.y >= 0.065, name).toBe(true);
      feet.push(ankle);
    };
    for (let i = 0; i < 128; i++) {
      hands.length = feet.length = 0;
      model.reset();
      move(model, name, i / 128);
      if (name === 'Russian Twist')
        expect(Math.abs(hands[0].distanceTo(hands[1]) - 0.118)).toBeLessThan(0.001);
      if (name === 'Skater Jump') expect(feet[0].distanceTo(feet[1])).toBeGreaterThanOrEqual(0.132);
    }
    model.dispose();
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
      expect(current.length, name).toBe(start.length);
      expect(current.every(Number.isFinite), name).toBe(true);
      let jump = 0;
      // Each matrix's final column is the part's position in metres.
      for (let j = 12; j < current.length; j += 16) {
        for (const axis of [j, j + 1, j + 2]) {
          jump = Math.max(jump, Math.abs(current[axis] - previous[axis]));
          if (Math.abs(current[axis] - start[axis]) > 0.001) moved = true;
        }
      }
      expect(jump, name).toBeLessThan(0.24);
      previous = current;
    }
    expect(moved, name).toBe(true);
    expect(
      start.every((value, i) => Math.abs(value - previous[i]) < 1e-6),
      name,
    ).toBe(true);
    model.dispose();
  }
});

test('the front rack stays high, row elbows clear the ribs and presses stack at the bottom', () => {
  for (const name of exercises) {
    const model = new Model();
    const overhead = name.includes('Shoulder Press') || name === 'Overhead Press';
    model.arm = (shoulder, elbow, hand) => {
      if (name === 'Front Squat') {
        expect(elbow.y >= shoulder.y && elbow.z > hand.z, name).toBe(true);
      }
      if (['Cable Row', 'Barbell Row', 'Pendlay Row', 'T-Bar Row'].includes(name)) {
        expect(Math.abs(elbow.x), name).toBeGreaterThan(0.22);
      }
      if (
        name.includes('Bench Press') ||
        name === 'Incline Press' ||
        name === 'Incline Dumbbell Press' ||
        overhead
      ) {
        expect(Math.hypot(hand.x - elbow.x, hand.z - elbow.z), name).toBeLessThan(0.025);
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
    expect(Math.abs(joint.x - ankle.x)).toBeLessThan(0.05);
  };
  for (const name of [
    'Lunge',
    'Reverse Lunge',
    'Split Squat',
    'Bulgarian Split Squat',
    'Walking Lunge',
  ] as const) {
    model.reset();
    move(model, name, name === 'Walking Lunge' ? 0.25 : 0.5);
  }
  model.arm = (shoulder) => {
    const fraction = (hip.z - shoulder.z) / (knee.z - shoulder.z);
    expect(Math.abs(hip.y - (shoulder.y + fraction * (knee.y - shoulder.y)))).toBeLessThan(0.01);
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
      expect(bounds.setFromObject(model.group, true).min.y, name).toBeGreaterThanOrEqual(-0.001);
      if (name === 'Pull-up' || name === 'Chin-up') {
        const head = model.group.getObjectByName('head')!;
        const bar = model.group.children[0];
        const distance = Math.hypot(
          head.position.y - bar.position.y,
          head.position.z - bar.position.z,
        );
        expect(distance, name).toBeGreaterThan(head.scale.y + bar.scale.x);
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
    expect(heights.length).toBe(2);
    expect(
      heights.every((height) => Math.abs(height) < 0.002),
      name,
    ).toBe(true);
    model.dispose();
  }
  const model = new Model();
  model.torso = (_hip, up) => expect(up.y).toBeGreaterThan(0.98);
  move(model, 'Kettlebell Swing', 0.25);
  model.dispose();
});
