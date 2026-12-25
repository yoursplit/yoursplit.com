import { add, along, bend, mix, sides, v, x, z, type Model, type Point } from './model.ts';

const { cos, sin, PI, sqrt } = Math;
const turn = 2 * PI;
const wave = (t: number) => (1 - cos(turn * t)) / 2;
const ramp = (t: number, start: number, end: number) =>
  wave(Math.max(0, Math.min(1, (t - start) / (end - start))) / 2);
const up = (angle: number) => v(0, cos(angle), sin(angle));

function torso(m: Model, hip: Point, tilt: number, time: number, twist = 0) {
  const axis = up(tilt);
  const right = along(v(cos(twist)), up(tilt + PI / 2), sin(twist));
  const chest = along(hip, axis, 0.449);
  m.torso(hip, axis, up(tilt * 0.55), right, time, axis, chest, false);
  return (side: number) => along(chest, right, side * 0.181);
}

function leg(m: Model, hip: Point, side: number, ankle: Point, toe = z) {
  const base = add(hip, side * 0.109, 0, 0);
  const knee = bend(base, ankle, v(0, ankle.z - hip.z, hip.y - ankle.y), 0.45, 0.43);
  m.leg(base, knee, ankle, toe);
}

// Periodic cubic interpolation keeps velocity continuous across foot strike, toe-off and recovery.
function cycle(keys: number[], phase: number) {
  const at = phase * keys.length;
  const i = Math.floor(at),
    t = at - i;
  const key = (offset: number) => keys[(i + offset + keys.length) % keys.length];
  const a = key(-1),
    b = key(0),
    c = key(1),
    d = key(2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

type Gait =
  | 'Walking'
  | 'Incline Walk'
  | 'Running'
  | 'Jogging'
  | 'Sprinting'
  | 'Treadmill Run'
  | 'High Knees'
  | 'Butt Kicks';

export function gait(m: Model, name: Gait, time: number) {
  const hill = name === 'Incline Walk';
  const walk = name === 'Walking' || hill;
  const knees = name === 'High Knees',
    kicks = name === 'Butt Kicks';
  const sprint = name === 'Sprinting';
  const pace = sprint ? 1.14 : name === 'Jogging' ? 0.74 : 1;
  const slope = hill ? 0.14 : 0;
  const belt = hill || name === 'Treadmill Run';
  const height = belt ? 0.105 + slope : 0;
  if (belt) {
    m.pad(v(0, height - 0.05 - slope, -1), v(0, height - 0.05 + slope, 1), 0.77, 0.1);
    for (const s of sides) {
      m.rail(v(s * 0.375, 0.026, -0.89), v(s * 0.375, 0.026, 0.83));
      m.rail(v(s * 0.375, 0.026, 0.83), v(s * 0.375, height + slope, 0.83));
      m.rail(v(s * 0.375, height + slope, 0.83), v(s * 0.375, height + 1.15, 0.71));
      m.rail(v(s * 0.375, height + 1.05, 0.71), v(s * 0.375, height + 1.05, 0.31));
    }
    m.pad(v(0, height + 1.12, 0.7), v(0, height + 1.29, 0.79), 0.79);
  }
  const step = wave(2 * time - 0.27);
  const hip = v(0, height + (walk ? 0.935 - 0.034 * step : 0.864 + 0.105 * step), 0);
  const feet = sides.map((side) => {
    const p = (time + (side === 1 ? 0.5 : 0)) % 1;
    let depth = cycle([0.245, 0.052, -0.19, -0.4, -0.412, -0.18, 0.147, 0.339], p) * pace;
    let lift = cycle([0, 0, 0, 0.028, 0.196, 0.241, 0.18, 0.09], p) * pace;
    let pitch = cycle([-0.08, 0, 0.09, 0.72, 1.32, 1.23, 0.66, 0.17], p);
    if (walk) {
      depth = cycle([0.27, 0.164, 0.04, -0.084, -0.208, -0.29, -0.11, 0.19], p);
      lift = cycle([0, 0, 0, 0, 0, 0.012, 0.069, 0.057], p);
      pitch = cycle([-0.22, 0, 0, 0, 0.24, 0.86, 0.57, -0.13], p);
    } else if (knees || kicks) {
      const drive = cycle([0, 0, 0, 0.14, 0.64, 1, 0.68, 0.18], p);
      depth = (knees ? 0.31 : -0.46) * drive;
      lift = (knees ? 0.42 : 0.36) * drive;
      pitch = (knees ? 0.31 : 1.63) * drive;
    }
    const toe = up(PI / 2 + pitch - slope);
    const contact = Math.max(0.155 * sin(pitch), -0.023 * sin(pitch));
    const ankle = v(
      side * 0.116,
      height + slope * depth + 0.068 + contact + Math.max(0, lift),
      depth,
    );
    // Never straighten past the heel, even at the longest stride.
    hip.y = Math.min(hip.y, ankle.y + sqrt(0.878 ** 2 - depth ** 2));
    return { side, ankle, toe, p };
  });
  const shoulder = torso(
    m,
    hip,
    hill ? 0.2 : sprint ? 0.31 : walk || knees || kicks ? 0.045 : 0.13,
    time,
    0.13 * cos(turn * time),
  );
  for (const { side, ankle, toe, p } of feet) {
    leg(m, hip, side, ankle, toe);
    const swing = (walk ? 0.38 : sprint ? 1.04 : 0.73) * -cos(turn * (p + (walk ? 0 : 0.086)));
    const upper = swing - (walk ? 0.12 : 0.32);
    const root = shoulder(side);
    const elbow = along(root, v(side * 0.31, -cos(upper), sin(upper)).normalize(), 0.301);
    const hand = along(elbow, up(PI - upper - (walk ? 0.38 : 1.57 + swing * 0.16)), 0.323);
    m.arm(root, elbow, hand);
  }
}

export function bike(m: Model, time: number) {
  const hub = v(0, 0.315, 0.16);
  const front = v(0, 0.32, 0.62);
  const seat = v(0, 0.939, -0.025);
  const bars = v(0, 1.129, 0.627);
  for (const depth of [-0.25, 0.65]) {
    m.rail(v(-0.28, 0.026, depth), v(0.28, 0.026, depth));
    m.rail(v(0, 0.026, depth), hub);
  }
  m.rail(seat, hub, 0.035);
  m.rail(hub, front, 0.055);
  m.rail(front, bars, 0.032);
  m.rail(along(bars, x, -0.32), along(bars, x, 0.32));
  m.pad(along(seat, z, -0.117), along(seat, z, 0.142), 0.225, 0.055);
  m.plate(front, x, 0.255, 0.094);
  m.plate(hub, x, 0.13, 0.103);
  const hip = add(seat, 0.012 * sin(turn * time), 0.125, 0);
  const shoulder = torso(m, hip, 0.734, time);
  for (const side of sides) {
    const angle = turn * time + (side === 1 ? PI : 0);
    const crank = add(hub, side * 0.079, 0, 0);
    const pin = along(crank, up(angle), 0.17);
    m.rail(crank, pin, 0.019);
    m.rail(pin, add(pin, side * 0.135, 0, 0), 0.015);
    const toe = up(PI / 2 + 0.15 + 0.155 * sin(angle));
    const ankle = along(add(pin, side * 0.069, 0.082, 0), toe, -0.089);
    leg(m, hip, side, ankle, toe);
    const hand = add(bars, side * 0.237, 0, 0);
    const root = shoulder(side);
    m.arm(root, bend(root, hand, v(side * 0.32, -1, -1)), hand);
  }
}

export function rower(m: Model, time: number) {
  // Legs, then the hip swing, then the arms. Reverse the sequence on the longer recovery.
  const legs = ramp(time, 0, 0.31) - ramp(time, 0.65, 1);
  const swing = ramp(time, 0.16, 0.365) - ramp(time, 0.53, 0.784);
  const pull = ramp(time, 0.25, 0.415) - ramp(time, 0.438, 0.62);
  const hip = v(0, 0.42, -0.287 - 0.514 * legs);
  const shoulder = torso(m, hip, 0.36 - 0.63 * swing, time);
  const wheel = v(0, 0.34, 0.725);
  m.plate(wheel, x, 0.289, 0.146);
  m.rail(v(0, 0.229, -1.08), wheel, 0.039);
  for (const depth of [-0.985, 0.709]) {
    m.rail(v(-0.256, 0.025, depth), v(0.256, 0.025, depth));
    m.rail(v(0, 0.025, depth), v(0, depth < 0 ? 0.236 : 0.339, depth));
  }
  m.pad(add(hip, 0, -0.137, -0.127), add(hip, 0, -0.137, 0.127), 0.35, 0.065);
  const handle = add(shoulder(-1), 0.181, -0.11 - pull * 0.09, 0.614 - 0.404 * pull);
  m.rail(add(handle, -0.298, 0, 0), add(handle, 0.298, 0, 0), 0.019);
  m.cable(handle, add(wheel, 0, 0.24, 0));
  for (const side of sides) {
    const toe = up(0.69);
    const ankle = v(side * 0.13, 0.209, 0.028);
    const plate = along(ankle, up(0.69 + PI / 2), 0.097);
    m.pad(along(plate, toe, -0.111), along(plate, toe, 0.212), 0.163, 0.057);
    leg(m, hip, side, ankle, toe);
    const root = shoulder(side),
      hand = add(handle, side * 0.242, 0, 0);
    m.arm(root, bend(root, hand, v(side * 0.82, -0.38, -1)), hand);
  }
}

export function stepper(m: Model, elliptical: boolean, time: number) {
  const hip = v(0, (elliptical ? 1.127 : 1.178) + 0.018 * cos(2 * turn * time), 0);
  const shoulder = torso(m, hip, elliptical ? 0.095 : 0.178, time);
  const mast = v(0, 1.394, 0.6);
  m.rail(v(0, 0.035, -0.61), v(0, 0.035, 0.6), 0.035);
  m.rail(v(0, 0.029, 0.6), mast, 0.042);
  m.pad(add(mast, 0, -0.08, -0.036), add(mast, 0, 0.08, 0.036), 0.312);
  for (const side of sides) {
    const depth = side * sin(turn * time);
    const pedal = v(
      side * 0.149,
      (elliptical ? 0.274 : 0.388) + (elliptical ? 0.063 : 0.137) * side * cos(turn * time),
      elliptical ? 0.249 * depth : 0.144,
    );
    m.pad(add(pedal, 0, 0, -0.133), add(pedal, 0, 0, 0.246), 0.182, 0.052);
    leg(m, hip, side, add(pedal, 0, 0.093, 0));
    const pivot = v(0.329 * side, 0.84, 0.528);
    const hand = add(pivot, 0, 0.445, elliptical ? -0.117 - 0.144 * depth : -0.233);
    m.rail(add(mast, 0, -0.554, 0), pivot);
    m.rail(pivot, mix(pivot, hand, 1.19));
    m.rail(pivot, add(pedal, 0, 0, 0.208));
    const root = shoulder(side);
    m.arm(root, bend(root, hand, v(side * 0.32, -1, -0.28)), hand);
  }
}

// The flight phase is a parabola. The feet separate only while off the ground.
function flight(t: number, start: number, end: number) {
  const u = (t - start) / (end - start);
  return Math.max(0, 4 * u * (1 - u));
}

export function jump(m: Model, name: 'Jump Rope' | 'Jumping Jacks' | 'Jump Squat', time: number) {
  const rope = name === 'Jump Rope',
    jack = name === 'Jumping Jacks';
  const spread = ramp(time, 0.09, 0.41) - ramp(time, 0.59, 0.91);
  const air = jack
    ? flight(time % 0.5, 0.09, 0.41)
    : rope
      ? flight(time, 0.28, 0.72)
      : flight(time, 0.39, 0.69);
  const squat = jack
    ? 0.056 * (1 - wave(2 * time))
    : rope
      ? 0.054 * (1 - wave(time))
      : 0.343 * (1 - ramp(time, 0, 0.38)) + 0.343 * ramp(time, 0.69, 1);
  const width = jack ? 0.097 + 0.387 * spread : rope ? 0.102 : 0.168;
  const tilt = jack || rope ? 0.042 : 1.61 * squat;
  const pitch = (rope ? 0.34 : 0.49) * air;
  const lift = air * (jack ? 0.085 : rope ? 0.077 : 0.255) + 0.155 * sin(pitch);
  const hip = v(
    0,
    0.068 + lift + sqrt(0.872 ** 2 - (width - 0.109) ** 2) - squat,
    jack || rope ? 0 : -0.686 * squat,
  );
  const shoulder = torso(m, hip, tilt, time);
  for (const side of sides) {
    leg(m, hip, side, v(side * width, 0.068 + lift, 0), up(PI / 2 + pitch));
    const root = shoulder(side);
    if (rope) {
      const angle = turn * time;
      const radial = up(angle);
      const hand = along(add(hip, side * 0.376, 0.015, 0.069), radial, 0.061);
      m.arm(root, bend(root, hand, v(side * 0.12, -1, -1)), hand);
      const grip = add(hand, side * 0.084, 0, 0);
      m.rail(add(hand, -side * 0.068, 0, 0), grip, 0.018);
      // Each half of the rope forms a smooth arc from its handle to the midpoint.
      let last = grip;
      for (let i = 1; i <= 18; i++) {
        const a = (PI * i) / 36;
        const point = along(v(grip.x * cos(a), grip.y, grip.z), radial, 1.006 * sin(a));
        m.cable(last, point);
        last = point;
      }
    } else if (jack) {
      const a = 0.158 + 2.687 * wave(time);
      const reach = (angle: number) => v(side * sin(angle), -cos(angle), 0);
      const elbow = along(root, reach(a - 0.182 * spread), 0.301);
      m.arm(root, elbow, along(elbow, reach(a + 0.524 * spread), 0.323));
    } else {
      const a = -0.79 + 3.72 * (ramp(time, 0.11, 0.472) - ramp(time, 0.61, 0.98));
      const elbow = along(add(root, side * 0.089, 0, 0), up(PI - a), 0.288);
      m.arm(root, elbow, along(add(elbow, side * 0.053, 0, 0), up(PI - a - 0.213), 0.319));
    }
  }
}

export function skate(m: Model, time: number) {
  const travel = ramp(time, 0.063, 0.437) - ramp(time, 0.563, 0.937);
  const air = flight(time % 0.5, 0.122, 0.378);
  const shift = 2 * travel - 1;
  const hip = v(0.395 * shift, 0.731 + 0.222 * air, -0.116);
  const shoulder = torso(m, hip, 0.51 - 0.22 * air, time, 0.31 * shift);
  for (const side of sides) {
    const swing = (1 - side * shift) / 2;
    const pass = sin(PI * swing);
    const foot = v(
      side * (0.533 - 1.14 * swing + 0.173 * pass),
      0.068 + 0.252 * air + 0.137 * swing,
      -0.54 * swing,
    );
    leg(m, hip, side, foot, up(PI / 2 + 0.777 * swing));
    const root = shoulder(side);
    const hand = add(
      root,
      side * (0.12 - 0.47 * swing + 0.253 * pass),
      -0.318 - 0.185 * pass,
      0.813 * swing - 0.472,
    );
    m.arm(root, bend(root, hand, v(side, -0.63, -0.55)), hand);
  }
}

export function burpee(m: Model, time: number) {
  const tuck = ramp(time, 0, 0.125) - ramp(time, 0.52, 0.729);
  const extend = ramp(time, 0.125, 0.24) - ramp(time, 0.405, 0.52);
  const press = ramp(time, 0.24, 0.321) - ramp(time, 0.321, 0.405);
  const air = flight(time, 0.731, 0.889);
  const reach = ramp(time, 0.558, 0.8) - ramp(time, 0.8, 1);
  // Ease the arm sweep through shoulder height while the body is also rising.
  const sweep = 2.99 * reach + 0.125 * sin(turn * reach);
  const hop = sin(PI * extend);
  const tilt = 0.035 + 1.245 * tuck + 0.212 * press + 0.29 * hop;
  const hip = v(
    0,
    0.939 - 0.53 * tuck + 0.066 * extend - 0.17 * press + 0.177 * air + 0.176 * hop,
    -0.235 * tuck + 0.214 * extend + 0.034 * press,
  );
  const shoulder = torso(m, hip, tilt, time);
  for (const side of sides) {
    const toe = up((PI / 2) * (1 + extend) + 0.36 * air);
    const ankle = v(
      side * (0.17 - 0.059 * extend),
      0.068 + 0.155 * -toe.y + 0.115 * hop + 0.15 * air,
      -0.86 * extend,
    );
    leg(m, hip, side, ankle, toe);
    const root = shoulder(side);
    const plant = time < 0.52 ? tuck : 1 - ramp(time, 0.52, 0.604);
    const reachOut = add(root, side * (0.141 + 0.059 * tuck), 0, 0);
    const target = mix(along(reachOut, up(PI - sweep), 0.58), v(side * 0.351, 0.068, 0.397), plant);
    target.y = Math.max(0.067, target.y);
    const hand = mix(root, target, Math.min(1, 0.622 / root.distanceTo(target)));
    m.arm(root, bend(root, hand, v(side * 1.43, 0, -1)), hand);
  }
}
