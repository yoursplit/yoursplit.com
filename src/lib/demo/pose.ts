import { add, along, bend, sides, v, x, z, type Model } from './model.ts';

export type Pose = 'preview' | 'rest' | 'celebrate';

const { cos, sin, PI } = Math;
const up = (angle: number) => v(0, cos(angle), sin(angle));

/** Rest on the heels and palms. For the victory jump, dip, push off, then soften the landing. */
export function pose(model: Model, name: Pose, time: number) {
  const rest = name === 'rest';
  const celebrating = name === 'celebrate';
  const breath = sin(2 * PI * time);
  const rise = celebrating ? Math.min(1, Math.max(0, (time - 0.1) / 0.25)) : 0;
  const reach = (1 - cos(PI * rise)) / 2;
  const dip = (start: number) => sin(PI * Math.min(1, Math.max(0, (time - start) / 0.22))) ** 2;
  const crouch = celebrating ? 0.14 * dip(0) + 0.09 * dip(0.62) : 0;
  const flight = Math.min(1, Math.max(0, (time - 0.22) / 0.4));
  const lift = celebrating ? 0.8 * flight * (1 - flight) : 0;
  const hip = rest ? v(0, 0.102, 0) : v(0, 0.935 + lift - crouch, -0.6 * crouch);
  const axis = up(rest ? -0.34 + 0.036 * breath : crouch * 1.3);
  const chest = along(hip, axis, 0.449);
  const nod = rest ? 0.08 + 0.12 * breath : -0.1 * reach;
  model.torso(hip, axis, up(nod), x, time, axis, chest, false);

  for (const side of sides) {
    const base = along(hip, x, side * 0.109);
    const ankle = rest
      ? v(side * 0.2, 0.066 + 0.023 * cos(0.37), side > 0 ? 0.58 : 0.78)
      : v(side * 0.185, 0.069 + lift, 0);
    const knee = bend(base, ankle, v(0.22 * side, rest ? 1 : 0, 1), 0.45, 0.43);
    model.leg(base, knee, ankle, rest ? up(0.37) : z);

    const shoulder = along(chest, x, side * 0.181);
    if (rest) {
      const hand = v(side * 0.307, 0.062, -0.49);
      model.arm(shoulder, bend(shoulder, hand, v(side, 0, -1)), hand);
    } else {
      const pump = celebrating ? dip(0.68) : 0;
      const angle = 0.4 + 1.84 * reach - 0.48 * pump;
      const elbow = add(shoulder, side * 0.301 * sin(angle), -0.301 * cos(angle), 0);
      const forearm = -0.4 + 3.17 * reach + 0.35 * pump;
      model.arm(shoulder, elbow, add(elbow, side * 0.3 * sin(forearm), -0.3 * cos(forearm), 0.12));
    }
  }
}
