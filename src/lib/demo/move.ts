import type { ExerciseName } from '../exercises.ts';
import { add, along, bend, mix, sides, v, x, y, z, type Model, type Point } from './model.ts';

const { PI, cos, sin, sqrt } = Math;
const half = PI / 2;
const arc = (angle: number) => v(0, cos(angle), sin(angle));
const wave = (phase: number) => (1 - cos(phase * 2 * PI)) / 2;
const ease = (n: number) => wave(Math.min(1, Math.max(0, n)) / 2);
const down = v(0, -1);
const back = v(0, 0, -1);

/** Metres, Y up, Z forward. One cycle includes both sides for alternating movements. */
export function move(m: Model, name: ExerciseName, time: number) {
	const t = wave(time);
	const arm = 0.09 + 1.48 * sin(t * half);
	const alternating = wave(2 * time);
	for (const side of sides) {
		const first = side === -1;
		const phase = (time + (first ? 0 : 0.5)) % 1;
		const stride = cos(phase * 2 * PI);
		const at = (width: number, height: number, depth: number) => v(side * width, height, depth);
		const offset = (p: Point, width: number, height: number, depth: number) => add(p, side * width, height, depth);
		let right = x;
		let tilt = 0;
		let headTilt = 0;
		let hip = v(0, 0.94, 0);
		let ankle = at(0.169, 0.068, 0);
		let toe = at(0.14, 0, 0.99);
		let knee: Point | undefined;
		let shoulderLift = 0;

		// Establish the supports and root of the body before solving the limbs.
		switch (name) {
			case 'Squat':
			case 'Bodyweight Squat':
			case 'Back Squat':
			case 'Front Squat':
			case 'Goblet Squat': {
				const shin = 0.025 + 0.45 * t;
				const thigh = 0.025 + 1.49 * t;
				ankle.x = side * 0.184;
				toe = at(0.215, 0, 0.977);
				knee = at(0.184 + 0.047 * t, ankle.y + 0.43 * cos(shin), 0.43 * sin(shin));
				const femur = sqrt(0.45 ** 2 - (knee.x - side * 0.109) ** 2);
				hip = v(0, knee.y + femur * cos(thigh), knee.z - femur * sin(thigh));
				tilt = (name === 'Front Squat' || name === 'Goblet Squat' ? 0.44 : 0.61) * sin(t * 1.85);
				break;
			}
			case 'Hack Squat': {
				tilt = -0.71;
				headTilt = tilt;
				hip = v(0, 0.81 - 0.405 * t, -0.412 + 0.35 * t);
				const base = v(0, 0.204, -0.319);
				if (first) {
					m.rail(base, along(base, arc(tilt), 1.63), 0.046);
					const pad = along(hip, arc(tilt + half), -0.18);
					m.pad(pad, along(pad, arc(tilt), 0.71), 0.37);
				}
				break;
			}
			case 'Deadlift':
			case 'Sumo Deadlift':
			case 'Trap Bar Deadlift':
			case 'Romanian Deadlift':
			case 'Kettlebell Swing':
			case 'Barbell Row':
			case 'T-Bar Row':
			case 'Pendlay Row':
			case 'Reverse Fly':
			case 'Dumbbell Row': {
				const sumo = name === 'Sumo Deadlift';
				const row = name.endsWith('Row') || name === 'Reverse Fly';
				const stiff = name === 'Romanian Deadlift' || name === 'Kettlebell Swing';
				const flex = row ? 1 : t;
				const shin = 0.04 + flex * (stiff || row ? 0.13 : sumo ? 0.32 : 0.16);
				const thigh = 0.04 + flex * (stiff ? 0.57 : row ? 0.65 : sumo ? 1.27 : 1.08);
				if (sumo) {
					ankle.x = side * 0.383;
					toe = at(0.55, 0, 0.835);
				}
				knee = at(sumo ? 0.34 + 0.082 * flex : 0.159, ankle.y + 0.43 * cos(shin), 0.43 * sin(shin));
				const length = sqrt(0.45 ** 2 - (Math.abs(knee.x) - 0.109) ** 2);
				hip = v(0, knee.y + length * cos(thigh), knee.z - length * sin(thigh));
				tilt = flex * (sumo ? 0.81 : name === 'Pendlay Row' ? 1.52 : 1.22);
				headTilt = tilt * 0.85;
				if (name === 'Dumbbell Row') {
					if (first) {
						knee = at(0.109, 0.387, hip.z);
						ankle = add(knee, 0, 0, -0.43);
						toe = down;
						m.bench(v(-0.136, 0.268, -0.82), v(-0.136, 0.268, 0.56), 0.27);
					} else {
						knee = undefined;
						ankle = at(0.28, 0.068, -0.26);
					}
				}
				break;
			}
			case 'Lunge':
			case 'Reverse Lunge':
			case 'Walking Lunge':
			case 'Split Squat':
			case 'Bulgarian Split Squat': {
				const walking = name === 'Walking Lunge';
				const elevated = name === 'Bulgarian Split Squat';
				const fixed = name === 'Split Squat' || elevated;
				const cycle = walking ? alternating : t;
				const length = fixed ? 1 : ease(cycle * 2.5);
				const depth = fixed ? t : ease((cycle - 0.37) / 0.63);
				const lead = walking ? phase < 0.5 : first;
				const front = name !== 'Reverse Lunge';
				const stepping = !fixed && (walking ? lead === (phase % 0.5 < 0.25) : lead === front);
				const lift = stepping ? 0.115 * sin(PI * length) : 0;
				const travel = fixed || walking ? 0 : (front ? 0.48 : -0.34) * length;
				hip = v(0, 0.94 - 0.114 * length - 0.345 * depth, travel - 0.027 * length);
				ankle = at(0.158, 0.068 + lift, travel + (lead ? 0.34 : -0.48) * length);
				if (!lead) {
					ankle.y += elevated ? 0.35 : 0.145 * length;
					toe = arc(half + (elevated ? 1.13 : 1.2 * length));
					if (elevated) {
						ankle.z = -0.694;
						toe = v(0, -0.4, -0.916);
						m.bench(v(side * 0.16, 0.244, -0.93), v(side * 0.16, 0.244, -0.63), 0.42);
					}
				}
				tilt = (elevated ? 0.31 : 0.145) * depth;
				break;
			}
			case 'Step-up': {
				const push = ease(t);
				hip = v(0, 0.94 + 0.31 * push, 0.355 * push);
				if (first) {
					ankle = at(0.15, 0.378, 0.355);
					m.pad(v(0, 0, 0.43), v(0, 0.31, 0.43), 0.7, 0.43);
				} else {
					ankle = at(0.15, 0.068 + 0.355 * push + 0.075 * sin(PI * push), 0.355 * push ** 3);
				}
				tilt = 0.29 * (1 - t);
				break;
			}
			case 'Farmer’s Carry':
				ankle.z = 0.235 * stride;
				ankle.y += 0.115 * Math.max(0, -sin(2 * PI * phase)) ** 2;
				hip.y -= 0.04 * stride ** 2;
				break;
			case 'Calf Raise':
				toe = arc(half + 0.73 * t);
				ankle = along(at(0.169, 0.068, 0.155), toe, -0.155);
				hip = v(0, ankle.y + 0.872, 0.126 * t);
				break;
			case 'Shrug':
				shoulderLift = 0.073 * t;
				break;
			case 'Pull-up':
			case 'Chin-up':
			case 'Hanging Leg Raise': {
				const raise = name === 'Hanging Leg Raise';
				hip = v(0, 1.17 + (raise ? 0 : 0.443 * t), raise ? 0 : -0.093 * t);
				tilt = raise ? 0 : -0.09 * t;
				const angle = raise ? 1.68 * t : 0.2;
				knee = offset(hip, 0.112, -0.45 * cos(angle), 0.45 * sin(angle));
				ankle = along(knee, arc(PI - (raise ? angle - 0.12 : -0.87)), 0.43);
				toe = arc(raise ? 2.42 - angle : 2.85);
				if (first) m.rail(v(-0.64, 2.202, 0), v(0.64, 2.202, 0));
				break;
			}
			case 'Dip':
				hip = v(0, 1.07 - 0.326 * t, -0.08 - 0.083 * t);
				tilt = 0.14 + 0.21 * t;
				knee = offset(hip, 0.116, -0.427, 0.124);
				ankle = offset(knee, 0, -0.25, -0.34);
				toe = down;
				m.rail(at(0.295, 0.916, -0.35), at(0.295, 0.916, 0.41));
				m.rail(at(0.295, 0, 0.35), at(0.295, 0.916, 0.35));
				break;
			case 'Bench Press':
			case 'Close-Grip Bench Press':
			case 'Dumbbell Bench Press':
			case 'Dumbbell Fly':
			case 'Skull Crusher':
			case 'Decline Bench Press':
			case 'Incline Bench Press':
			case 'Incline Press':
			case 'Incline Dumbbell Press': {
				const decline = name === 'Decline Bench Press';
				tilt = -half + (name.startsWith('Incline') ? 0.575 : decline ? -0.26 : 0);
				hip = v(0, decline ? 0.742 : 0.574, 0);
				headTilt = tilt;
				ankle = at(0.263, 0.068, 0.428);
				if (first) {
					const pad = along(hip, arc(tilt + half), -0.17);
					m.bench(along(pad, arc(tilt), -0.205), along(pad, arc(tilt), 0.89));
				}
				break;
			}
			case 'Push-up':
			case 'Plank':
			case 'Mountain Climber': {
				const climbing = name === 'Mountain Climber';
				const plank = name === 'Plank';
				const rise = plank ? 0.116 + 0.006 * t : 0.346 - (climbing ? 0 : 0.301 * t);
				tilt = half - rise;
				headTilt = tilt;
				const pull = climbing && phase < 0.5 ? alternating : 0;
				ankle = at(0.121, 0.213 + pull * 0.09, -0.866 + pull * 0.577);
				toe = down;
				hip = along(v(0, 0.213, -0.866), arc(tilt), 0.875);
				const leg = offset(hip, 0.109, 0, 0);
				knee = pull > 0 ? bend(leg, ankle, v(0.42 * side, -1, 0.3), 0.45, 0.43) : mix(leg, ankle, 0.51);
				break;
			}
			case 'Side Plank':
				tilt = 1.283 + t * 0.006;
				right = arc(tilt - half);
				headTilt = tilt;
				hip = along(v(0, 0.17, -0.88), arc(tilt), 0.875);
				ankle = along(v(0, 0.17, -0.88), right, 0.089 * side);
				knee = along(mix(hip, ankle, 0.51), right, 0.053 * side);
				toe = x;
				break;
			case 'Crunch':
			case 'Sit-up':
			case 'Dead Bug':
			case 'Hip Thrust':
			case 'Glute Bridge': {
				const thrust = name === 'Hip Thrust';
				const bridge = thrust || name === 'Glute Bridge';
				const angle = thrust ? -1.04 - 0.55 * t : bridge ? -half - 0.635 * t : -half;
				const shoulder = v(0, thrust ? 0.514 : 0.148, -0.457);
				hip = along(shoulder, arc(angle), -0.449);
				tilt = angle + (name === 'Sit-up' ? 1.41 * t : name === 'Crunch' ? 0.49 * t : 0);
				headTilt = bridge ? -half + (thrust ? 0.5 : 0) : tilt + 0.17 * t;
				ankle = at(0.164, 0.068, 0.462);
				if (name === 'Dead Bug') {
					const extend = phase < 0.5 ? alternating : 0;
					knee = along(offset(hip, 0.119, 0, 0), arc(1.32 * extend), 0.45);
					ankle = along(knee, arc(half + 0.18 * extend), 0.43);
					toe = arc(0.1 + extend * 0.17);
				}
				if (thrust && first) {
					m.bench(v(0, 0.338, -0.754), v(0, 0.338, -0.367), 0.78);
					m.bar(add(hip, 0, 0.19, 0.04));
				}
				break;
			}
			case 'Leg Press':
			case 'Cable Row':
			case 'Leg Curl':
			case 'Leg Extension':
			case 'Chest Press':
			case 'Pec Deck':
			case 'Lat Pulldown':
			case 'Dumbbell Shoulder Press':
			case 'Shoulder Press':
			case 'Preacher Curl':
			case 'Incline Curl': {
				const incline = name === 'Incline Curl';
				const press = name === 'Leg Press';
				const row = name === 'Cable Row';
				const legs = name === 'Leg Extension' || name === 'Leg Curl';
				tilt = press ? -0.78 : incline ? -0.53 : name === 'Preacher Curl' ? 0.15 : -0.067;
				headTilt = tilt * 0.72;
				hip = v(0, legs ? 0.596 : 0.509, 0);
				if (first) {
					m.bench(v(0, hip.y - 0.148, -0.144), v(0, hip.y - 0.148, 0.322), incline ? 0.258 : 0.384);
					if (!row && name !== 'Preacher Curl') {
						const pad = along(hip, arc(tilt + half), -0.174);
						m.pad(pad, along(pad, arc(tilt), 0.67), 0.313);
					}
				}
				ankle = at(0.21, 0.068, 0.436);
				if (legs) {
					knee = offset(hip, 0.143, -0.029, 0.443);
					const angle = (name === 'Leg Curl' ? t : 1 - t) * 1.55;
					ankle = along(knee, arc(half + angle), 0.43);
					toe = arc(angle);
					const roller = along(ankle, toe, name === 'Leg Curl' ? -0.124 : 0.124);
					m.rail(at(0.267, knee.y, knee.z), at(0.267, roller.y, roller.z));
					if (first) m.plate(v(0, roller.y, roller.z), x, 0.061, 0.555);
				}
				if (press || row) {
					const path = arc(press ? 0.79 : 1.74);
					ankle = along(offset(hip, 0.165, 0, 0), path, press ? 0.857 - 0.368 * t : 0.815);
					toe = arc(press ? -0.781 : 0.16);
					knee = bend(offset(hip, 0.109, 0, 0), ankle, v(side * 0.3, 1, -0.7), 0.45, 0.43);
					if (first) {
						const plate = along(v(0, ankle.y, ankle.z), path, 0.112);
						m.pad(along(plate, toe, -0.19), along(plate, toe, 0.27), 0.595);
					}
					if (press) m.rail(at(0.33, 0.726, 0.22), at(0.33, 1.477, 0.98));
				}
				break;
			}
		}

		const up = arc(tilt);
		const front = right.clone().cross(up);
		const base = along(hip, right, 0.109 * side);
		const chest = along(hip, up, 0.449);
		const shoulder = along(along(chest, right, 0.181 * side), up, shoulderLift);
		if (first) m.torso(hip, up, arc(headTilt), right, time);
		m.leg(base, knee ?? bend(base, ankle, v(0.16 * side, 0, 1), 0.45, 0.43), ankle, toe);

		let hand: Point;
		let elbow: Point | undefined;
		let pole = v(side * 0.33, -1, -0.61);
		switch (name) {
			case 'Hack Squat':
				hand = offset(chest, 0.27, 0.056, 0.151);
				m.rail(hand, add(hand, 0, 0, -0.387));
				break;
			case 'Squat':
			case 'Bodyweight Squat':
				elbow = along(shoulder, arc(PI - arm), 0.301);
				hand = along(elbow, arc(PI - arm - 0.115), 0.323);
				break;
			case 'Back Squat':
			case 'Front Squat': {
				const frontRack = name === 'Front Squat';
				const bar = along(along(chest, front, frontRack ? 0.127 : -0.149), up, 0.085);
				hand = offset(bar, frontRack ? 0.235 : 0.394, 0, 0);
				pole = frontRack ? v(side * 0.4, -0.1, 1) : v(side, -1, -1);
				if (first) m.bar(bar);
				break;
			}
			case 'Goblet Squat': {
				const grip = along(chest, front, 0.236);
				hand = offset(grip, 0.087, 0, 0);
				if (first) m.bell(grip, down);
				break;
			}
			case 'Lunge':
			case 'Reverse Lunge':
			case 'Bulgarian Split Squat':
			case 'Split Squat':
			case 'Step-up':
			case 'Walking Lunge':
				hand = offset(hip, 0.182, 0.064, 0.06);
				pole = v(side, 0, -1);
				break;
			case 'Deadlift':
			case 'Romanian Deadlift':
			case 'Sumo Deadlift':
			case 'Trap Bar Deadlift': {
				const trap = name === 'Trap Bar Deadlift';
				const width = trap ? 0.344 : name === 'Sumo Deadlift' ? 0.133 : 0.279;
				const depth = trap ? 0 : 0.174 + 0.014 * sin(PI * t);
				const drop = sqrt(0.624 ** 2 - (width - 0.181) ** 2 - (depth - shoulder.z) ** 2);
				hand = at(width, shoulder.y - drop, depth);
				elbow = mix(shoulder, hand, 0.483);
				if (trap) {
					for (const sign of sides) {
						const corner = at(width, hand.y, sign * 0.325);
						m.rail(hand, corner);
						m.rail(corner, v(0, hand.y, corner.z));
					}
					m.rail(hand, at(0.735, hand.y, 0));
					m.plate(at(0.601, hand.y, 0), x, 0.174, 0.09);
				} else if (first) m.bar(v(0, hand.y, hand.z), name === 'Sumo Deadlift' ? 0.241 : 0.226);
				break;
			}
			case 'Kettlebell Swing': {
				const swing = 1.58 - 2.32 * t;
				const path = arc(PI - swing);
				hand = along(offset(chest, 0.073, 0, 0), path, 0.61);
				elbow = mix(shoulder, hand, 0.49);
				if (first) m.bell(v(0, hand.y, hand.z), path);
				break;
			}
			case 'Barbell Row':
			case 'Pendlay Row':
			case 'Dumbbell Row':
			case 'T-Bar Row': {
				const single = name === 'Dumbbell Row';
				const landmine = name === 'T-Bar Row';
				const start = offset(chest, single ? 0.246 : landmine ? 0.113 : 0.29, -0.61, 0.01);
				const finish = offset(hip, Math.abs(start.x), -0.089, 0.286);
				hand = mix(start, finish, t);
				pole = back;
				if (single) {
					if (first) hand = at(0.16, 0.374, 0.343);
					else m.dumbbell(hand);
				} else if (first) {
					const center = v(0, hand.y, hand.z);
					if (landmine) {
						const anchor = v(0, 0.03, -1.14);
						const end = mix(anchor, center, 1.17);
						m.rail(anchor, end);
						m.rail(hand, at(-0.113, hand.y, hand.z));
						m.plate(end, center.clone().sub(anchor).normalize(), 0.147, 0.08);
					} else m.bar(center, name === 'Pendlay Row' ? start.y : 0.153);
				}
				break;
			}
			case 'Bench Press':
			case 'Close-Grip Bench Press':
			case 'Dumbbell Bench Press':
			case 'Decline Bench Press':
			case 'Incline Press':
			case 'Incline Dumbbell Press':
			case 'Incline Bench Press':
			case 'Chest Press': {
				const machine = name === 'Chest Press';
				const dumbbell = name.includes('Dumbbell');
				const narrow = name === 'Close-Grip Bench Press';
				const width = dumbbell ? 0.195 + 0.19 * t : narrow ? 0.191 : 0.363;
				const path = machine ? z : y;
				hand = along(offset(chest, width, 0, 0), path, (narrow || dumbbell ? 0.616 : 0.586) - 0.368 * t);
				hand = along(hand, up, -0.112 * t);
				pole = along(v(side * (narrow ? 0.22 : 0.76), 0, 0), up, -0.84);
				if (dumbbell) m.dumbbell(hand, x);
				else if (machine) {
					m.rail(hand, offset(hand, 0.12, 0, 0));
					m.rail(offset(hand, 0.12, 0, 0), at(0.483, 0.34, -0.09));
				} else if (first) m.bar(v(0, hand.y, hand.z), 0.159);
				break;
			}
			case 'Dumbbell Fly':
			case 'Cable Fly':
			case 'Pec Deck':
			case 'Reverse Fly':
			case 'Lateral Raise':
			case 'Front Raise': {
				const reverse = name === 'Reverse Fly';
				const raise = name.endsWith('Raise');
				const lateral = name !== 'Front Raise';
				const a = raise ? 0.19 + 1.34 * t : reverse ? 0.15 + 1.3 * t : 1.37 * (1 - t) - 0.135;
				const axis = raise ? down : reverse ? arc(2.92) : front;
				const out = lateral ? at(1, 0, 0) : z;
				const direction = (angle: number) => along(axis.clone().multiplyScalar(cos(angle)), out, sin(angle));
				elbow = along(shoulder, direction(a + 0.15), 0.301);
				hand = along(elbow, direction(a - 0.15), 0.323);
				if (name === 'Cable Fly') {
					const pulley = at(1.035, 1.474, -0.29);
					m.rail(at(1.035, 0, -0.29), pulley);
					m.cable(pulley, hand);
				} else if (name === 'Pec Deck') {
					const top = at(0.345, 1.82, -0.063);
					m.rail(top, add(hand, 0, 0.42, 0));
					m.rail(add(hand, 0, 0.42, 0), hand);
				} else m.dumbbell(hand, lateral ? z : x);
				break;
			}
			case 'Dumbbell Shoulder Press':
			case 'Shoulder Press':
			case 'Overhead Press': {
				const bar = name === 'Overhead Press';
				hand = offset(chest, bar ? 0.278 : 0.383 - 0.159 * t, 0.081 + 0.534 * t, bar ? 0.208 * (1 - ease((t - 0.64) / 0.36)) : 0.09 * (1 - t));
				pole = v(side, -0.7, 0);
				if (!bar) m.dumbbell(hand, x);
				else if (first) m.bar(v(0, hand.y, hand.z), 0.148);
				break;
			}
			case 'Barbell Curl':
			case 'Biceps Curl':
			case 'Dumbbell Curl':
			case 'Hammer Curl':
			case 'EZ-Bar Curl':
			case 'Cable Curl':
			case 'Preacher Curl':
			case 'Incline Curl': {
				const preacher = name === 'Preacher Curl';
				const cable = name === 'Cable Curl';
				const angle = (preacher ? 0.88 : 0.22) + (preacher ? 1.91 : 2.14) * t;
				const width = preacher ? 0.156 : name === 'EZ-Bar Curl' ? 0.22 : 0.276;
				elbow = offset(chest, width, preacher ? -0.221 : -0.288, preacher ? 0.215 : 0.035);
				hand = along(elbow, arc(PI - angle), 0.323);
				if (preacher && first) m.pad(add(chest, 0, -0.062, -0.018), add(chest, 0, -0.369, 0.27), 0.486);
				if (cable) {
					const pulley = v(0, 0.07, 0.69);
					m.cable(hand, pulley);
					if (first) m.rail(pulley, v(0, 1.32, 0.69));
				} else if (name === 'Barbell Curl' || name === 'EZ-Bar Curl' || preacher) {
					if (first) m.bar(v(0, hand.y, hand.z), 0.125, name === 'EZ-Bar Curl');
				} else m.dumbbell(hand, name === 'Hammer Curl' ? z : x);
				break;
			}
			case 'Triceps Pushdown':
			case 'Face Pull':
			case 'Lat Pulldown':
			case 'Cable Row': {
				const lat = name === 'Lat Pulldown';
				const face = name === 'Face Pull';
				const row = name === 'Cable Row';
				const pulley = lat ? v(0, 1.991, 0.185) : face ? v(0, 1.63, 1.11) : row ? v(0, 0.628, 1.14) : v(0, 2.047, 0.56);
				if (first) m.rail(pulley, add(pulley, 0, 0, 0.15), 0.048);
				if (lat) {
					hand = offset(chest, 0.387, 0.54 - t * 0.478, 0.198);
					pole = v(side, -1, 0);
					if (first) {
						m.rail(hand, offset(hand, -0.774, 0, 0));
						m.cable(v(0, hand.y, hand.z), pulley);
					}
				} else {
					if (face) {
						hand = offset(chest, 0.089 + 0.165 * t, 0.116 + 0.127 * t, 0.59 - 0.49 * t);
						pole = v(side, 0, -0.18);
					} else if (row) {
						hand = offset(chest, 0.123, -0.054 - 0.121 * t, 0.609 - t * 0.386);
						pole = back;
					} else {
						elbow = offset(chest, 0.209, -0.294, 0.067);
						hand = along(elbow, arc(1.236 + 1.664 * t), 0.323);
					}
					const junction = mix(v(0, hand.y, hand.z), pulley, 0.23);
					m.cable(hand, junction);
					if (first) m.cable(junction, pulley);
				}
				break;
			}
			case 'Triceps Extension':
			case 'Skull Crusher': {
				const standing = name === 'Triceps Extension';
				elbow = offset(chest, 0.171, 0.265, -0.142);
				hand = along(elbow, arc(-0.112 - 1.974 * t), 0.323);
				if (standing) {
					hand.x = side * 0.069;
					if (first) m.dumbbell(v(0, hand.y, hand.z), hand.clone().sub(elbow).setX(0).normalize());
				} else if (first) m.bar(v(0, hand.y, hand.z), 0.104, true);
				break;
			}
			case 'Calf Raise':
			case 'Shrug':
			case 'Farmer’s Carry':
				hand = offset(shoulder, 0.149, -0.598, name === 'Farmer’s Carry' ? -0.077 * stride : 0.054);
				elbow = mix(shoulder, hand, 0.49);
				m.dumbbell(hand);
				break;
			case 'Pull-up':
			case 'Chin-up':
			case 'Hanging Leg Raise':
				hand = at(name === 'Pull-up' ? 0.391 : 0.203, 2.202, 0);
				pole = name === 'Chin-up' ? v(side * 0.27, -1, 0.32) : v(side, -0.6, -0.15);
				break;
			case 'Dip':
				hand = at(0.295, 0.916, 0);
				pole = back;
				break;
			case 'Push-up':
			case 'Mountain Climber':
				hand = at(0.284, 0.063, 0.405);
				pole = v(side * 0.687, 0, -1);
				break;
			case 'Plank':
				elbow = at(0.181, 0.066, shoulder.z);
				hand = offset(elbow, 0, 0, 0.323);
				break;
			case 'Side Plank':
				if (first) {
					elbow = v(0, 0.066, shoulder.z);
					hand = add(elbow, 0.323, 0, 0);
				} else {
					hand = along(shoulder, y, 0.624);
					elbow = mix(shoulder, hand, 0.49);
				}
				break;
			case 'Dead Bug': {
				const extend = phase >= 0.5 ? alternating : 0;
				hand = along(shoulder, arc(-1.41 * extend), 0.624);
				elbow = mix(shoulder, hand, 0.49);
				break;
			}
			case 'Glute Bridge':
				hand = offset(shoulder, 0.172, -0.085, 0.59);
				elbow = mix(shoulder, hand, 0.49);
				break;
			case 'Hip Thrust':
				hand = offset(hip, 0.263, 0.19, 0.04);
				pole = v(side, -1, 0);
				break;
			case 'Crunch':
			case 'Sit-up':
				hand = along(offset(chest, -0.107, 0, 0), front, 0.157);
				pole = along(front, up, -0.73);
				break;
			case 'Leg Extension':
			case 'Leg Curl':
			case 'Leg Press':
				hand = offset(hip, 0.242, -0.091, 0.071);
				pole = back;
				break;
			default: {
				const missing: never = name;
				throw new Error(`No movement for ${missing}`);
			}
		}
		m.arm(shoulder, elbow ?? bend(shoulder, hand, pole), hand);
	}
}
