import * as T from 'three';
import { classic, type Character } from '../character.ts';

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Point = T.Vector3;
export const x = v(1),
  y = v(0, 1),
  z = v(0, 0, 1);
export const add = (p: Point, a: number, b: number, c: number) => v(p.x + a, p.y + b, p.z + c);
export const along = (p: Point, axis: Point, distance: number) =>
  p.clone().addScaledVector(axis, distance);
export const mix = (p: Point, q: Point, t: number) => p.clone().lerp(q, t);
export const sides = [-1, 1] as const;

// Two-bone inverse kinematics. The pole picks the direction of the bend, perpendicular to the limb.
export function bend(from: Point, to: Point, pole: Point, a = 0.301, b = 0.323) {
  const length = Math.max(0.001, from.distanceTo(to));
  const axis = to.clone().sub(from).normalize();
  const projection = (length * length + a * a - b * b) / (2 * length);
  const outward = along(pole, axis, -pole.dot(axis)).normalize();
  return along(
    along(from, axis, projection),
    outward,
    Math.sqrt(Math.max(0, a * a - projection * projection)),
  );
}

const finish = (color: number) =>
  new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.08 });

// Rounded band fitted to Classic's oval head.
function headband() {
  const profile = [
    [0.029, -0.002],
    [0.03, 0.006],
    [0.035, 0.009],
    [0.053, 0.01],
    [0.072, 0.009],
    [0.076, 0.006],
    [0.077, -0.002],
  ];
  return new T.LatheGeometry(
    profile.map(([h, r]) => new T.Vector2(0.142 * Math.sqrt(1 - (h / 0.148) ** 2) + r, h)),
    48,
  );
}

function eyeShape(eyes: Character['eyes']) {
  if (eyes === 'happy') {
    const arc = new T.QuadraticBezierCurve3(v(-0.022, -0.006), v(0, 0.03), v(0.022, -0.006));
    return new T.TubeGeometry(arc, 16, 0.008, 10);
  }
  if (eyes === 'focused') {
    const shape = new T.Shape();
    shape.moveTo(-0.022, 0.004);
    shape.lineTo(0.022, 0.024);
    shape.bezierCurveTo(0.024, -0.033, -0.02, -0.033, -0.022, 0.004);
    return new T.ShapeGeometry(shape);
  }
  const flat = eyes === 'sleepy';
  return new T.SphereGeometry(1, 24, 16).scale(flat ? 0.024 : 0.016, flat ? 0.008 : 0.03, 0.008);
}

/** One scene per open viewer. Each exercise draws the same parts in the same order throughout its loop. */
export class Model {
  readonly group = new T.Group();
  private sphere = new T.SphereGeometry(1, 28, 20);
  private cylinder = new T.CylinderGeometry(1, 1, 1, 28);
  private block = new T.BoxGeometry();
  private band = headband();
  private rim = new T.TorusGeometry(0.043, 0.0055, 8, 36);
  private arch = new T.TorusGeometry(0.151, 0.012, 10, 40, Math.PI);
  private eye;
  private ink = finish(0x242529);
  private accent;
  private white = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
  private shoe;
  private character: Character;
  private metal = finish(0x9399a3);
  private rubber = finish(0x4c5260);
  private cursor = 0;

  constructor(character = classic, color = '#2b63f6') {
    this.character = character;
    this.eye = eyeShape(character.eyes);
    this.accent = finish(new T.Color(color).getHex());
    this.shoe =
      character.shoes === 'white'
        ? finish(0xe4e7ef)
        : character.shoes === 'ink'
          ? this.ink
          : this.accent;
  }

  reset() {
    this.cursor = 0;
  }

  private part(
    shape: T.BufferGeometry,
    material: T.Material,
    center: Point,
    size: Point,
    direction = y,
  ) {
    let mesh = this.group.children[this.cursor++];
    if (!mesh) {
      mesh = new T.Mesh(shape, material);
      this.group.add(mesh);
    }
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.quaternion.setFromUnitVectors(y, direction);
    return mesh;
  }

  private rod(a: Point, b: Point, r: number, material: T.Material) {
    this.part(
      this.cylinder,
      material,
      mix(a, b, 0.5),
      v(r, a.distanceTo(b), r),
      b.clone().sub(a).normalize(),
    );
  }

  private capsule(a: Point, b: Point, radius: number, material = this.ink) {
    this.rod(a, b, radius, material);
    for (const p of [a, b]) this.part(this.sphere, material, p, v().setScalar(radius));
  }

  /** A line of gym equipment, a pad and a cable, all in the same quiet grey. */
  rail(a: Point, b: Point, radius = 0.024) {
    this.rod(a, b, radius, this.metal);
  }

  cable(a: Point, b: Point) {
    this.rod(a, b, 0.007, this.rubber);
  }

  pad(a: Point, b: Point, width: number, thickness = 0.085) {
    this.part(
      this.block,
      this.rubber,
      mix(a, b, 0.5),
      v(width, a.distanceTo(b), thickness),
      b.clone().sub(a).normalize(),
    );
  }

  bench(a: Point, b: Point, width = 0.32) {
    this.pad(a, b, width);
    for (const f of [0.12, 0.88]) {
      const p = mix(a, b, f);
      const base = v(p.x, 0.024, p.z);
      this.rail(base, p);
      this.rail(along(base, x, -0.21), along(base, x, 0.21));
    }
  }

  plate(p: Point, axis: Point, radius: number, depth: number) {
    this.rod(along(p, axis, -depth / 2), along(p, axis, depth / 2), radius, this.rubber);
  }

  bar(center: Point, radius = 0.185, ez = false) {
    for (const side of sides) {
      const at = (offset: number, height = 0) => add(center, side * offset, height, 0);
      if (ez) {
        this.rail(center, at(0.11, 0.04), 0.016);
        this.rail(at(0.11, 0.04), at(0.33, -0.04), 0.016);
        this.rail(at(0.33, -0.04), at(0.46), 0.016);
      }
      this.rail(ez ? at(0.46) : center, at(0.78), 0.018);
      this.plate(at(0.64), x, radius, 0.078);
      this.rail(at(0.69), at(0.78), 0.032);
    }
  }

  dumbbell(center: Point, axis = z) {
    this.rail(along(center, axis, -0.14), along(center, axis, 0.14), 0.016);
    for (const side of sides) this.plate(along(center, axis, side * 0.111), axis, 0.087, 0.064);
  }

  bell(handle: Point, direction: Point) {
    const center = along(handle, direction, 0.18);
    this.part(this.sphere, this.rubber, center, v().setScalar(0.118));
    this.rail(along(handle, x, -0.106), along(handle, x, 0.106), 0.017);
    for (const side of sides)
      this.rail(along(handle, x, side * 0.106), along(center, x, side * 0.07), 0.017);
  }

  torso(
    hip: Point,
    up: Point,
    headUp: Point,
    right: Point,
    time: number,
    lower: Point,
    shoulder: Point,
    supportedHead: boolean,
  ) {
    const segment = (start: Point, axis: Point, length: number) => {
      const orientation = new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(right, axis, right.clone().cross(axis)),
      );
      const torso = this.part(
        this.cylinder,
        this.ink,
        along(start, axis, length / 2),
        v(0.164, length, 0.126),
      );
      torso.quaternion.copy(orientation);
      for (const h of [0, length]) {
        this.part(
          this.sphere,
          this.ink,
          along(start, axis, h),
          v(0.164, 0.15, 0.126),
        ).quaternion.copy(orientation);
      }
    };
    const pelvis = along(hip, lower, 0.05);
    if (lower === up) segment(pelvis, up, 0.39);
    else {
      // Keep the lumbar segment down while the upper trunk curls.
      segment(pelvis, lower, 0.13);
      segment(along(hip, lower, 0.18), up, 0.26);
    }
    // When the trunk twists and the chin tucks, rebuild perpendicular head axes.
    const face = right.clone().cross(headUp).normalize();
    const headRight = headUp.clone().cross(face);
    const head = along(
      along(along(shoulder, supportedHead ? headUp : up, 0.141), headUp, 0.147),
      face,
      0.014,
    );
    this.capsule(shoulder, head, 0.057);
    const rotation = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(headRight, headUp, face),
    );
    const faceMesh = this.part(this.sphere, this.ink, head, v(0.142, 0.148, 0.141));
    faceMesh.name = 'head';
    faceMesh.quaternion.copy(rotation);
    // Keep every piece in the head's local axes, including during a chin tuck.
    const at = (a: number, b: number, c: number) => v(a, b, c).applyQuaternion(rotation).add(head);
    const gear = (shape: T.BufferGeometry, center: Point, size = v(1, 1, 1)) =>
      this.part(shape, this.accent, center, size).quaternion.copy(rotation);
    const { headwear, glasses, eyes } = this.character;
    if (headwear === 'headband') gear(this.band, head);
    if (headwear === 'beanie' || headwear === 'cap') {
      gear(this.sphere, at(0, 0.056, 0), v(0.151, 0.116, 0.151));
      gear(this.band, head, v(1.055, 1, 1.055));
      if (headwear === 'beanie') gear(this.sphere, at(0, 0.175, 0), v().setScalar(0.031));
      else {
        gear(this.sphere, at(0, 0.045, -0.145), v(0.123, 0.012, 0.093));
        this.part(
          this.sphere,
          this.ink,
          at(0, 0.06, 0.149),
          v(0.043, 0.028, 0.008),
        ).quaternion.copy(rotation);
        this.rod(at(-0.044, 0.039, 0.154), at(0.044, 0.039, 0.154), 0.009, this.accent);
      }
    }
    if (headwear === 'headphones') gear(this.arch, at(0, 0.007, 0));
    if (glasses) this.rod(at(-0.014, -0.019, 0.157), at(0.014, -0.019, 0.157), 0.0055, this.accent);
    const blink = Math.min(1, Math.abs(time - 0.963) / 0.021);
    for (const side of sides) {
      if (headwear === 'headphones') {
        this.rod(at(side * 0.13, -0.01, 0), at(side * 0.162, -0.01, 0), 0.061, this.rubber);
        gear(this.sphere, at(side * 0.164, -0.01, 0), v(0.022, 0.058, 0.058));
      }
      const turn = new T.Quaternion().setFromAxisAngle(y, side * 0.36);
      if (glasses) {
        gear(this.rim, at(side * 0.054, -0.019, 0.144)).multiply(turn);
        this.rod(at(side * 0.094, -0.019, 0.128), at(side * 0.143, -0.006, 0), 0.005, this.accent);
      }
      this.part(
        this.eye,
        this.white,
        at(side * 0.05, -0.019, 0.134),
        v(side, eyes === 'classic' ? 0.13 + 0.87 * blink : 1, 1),
      )
        .quaternion.copy(rotation)
        .multiply(turn);
    }
  }

  arm(shoulder: Point, elbow: Point, hand: Point) {
    this.capsule(shoulder, elbow, 0.065);
    this.capsule(elbow, hand, 0.061);
    if (this.character.wristbands)
      this.rod(mix(elbow, hand, 0.61), mix(elbow, hand, 0.82), 0.068, this.accent);
  }

  leg(hip: Point, knee: Point, ankle: Point, toe: Point) {
    this.capsule(hip, knee, 0.08);
    this.capsule(knee, ankle, 0.069);
    this.capsule(along(ankle, toe, -0.023), along(ankle, toe, 0.155), 0.066, this.shoe);
  }

  dispose() {
    for (const item of new Set([
      this.sphere,
      this.cylinder,
      this.block,
      this.band,
      this.rim,
      this.arch,
      this.eye,
      this.ink,
      this.white,
      this.accent,
      this.shoe,
      this.metal,
      this.rubber,
    ]))
      item.dispose();
  }
}
