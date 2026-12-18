import * as T from 'three';

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Point = T.Vector3;
export const x = v(1), y = v(0, 1), z = v(0, 0, 1);
export const add = (p: Point, a: number, b: number, c: number) => v(p.x + a, p.y + b, p.z + c);
export const along = (p: Point, axis: Point, distance: number) => p.clone().addScaledVector(axis, distance);
export const mix = (p: Point, q: Point, t: number) => p.clone().lerp(q, t);
export const sides = [-1, 1] as const;

// Two-bone inverse kinematics. The pole picks the direction of the bend, perpendicular to the limb.
export function bend(from: Point, to: Point, pole: Point, a = 0.301, b = 0.323) {
	const length = Math.max(0.001, from.distanceTo(to));
	const axis = to.clone().sub(from).normalize();
	const projection = (length * length + a * a - b * b) / (2 * length);
	const outward = along(pole, axis, -pole.dot(axis)).normalize();
	return along(along(from, axis, projection), outward, Math.sqrt(Math.max(0, a * a - projection * projection)));
}

const finish = (color: number) => new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.08 });

// Rounded band fitted to Classic's oval head.
function headband() {
	const profile = [[0.029, -0.002], [0.03, 0.006], [0.035, 0.009], [0.053, 0.01], [0.072, 0.009], [0.076, 0.006], [0.077, -0.002]];
	return new T.LatheGeometry(profile.map(([h, r]) => new T.Vector2(0.142 * Math.sqrt(1 - (h / 0.148) ** 2) + r, h)), 48);
}

/** One scene per open viewer. Each exercise draws the same parts in the same order throughout its loop. */
export class Model {
	readonly group = new T.Group();
	private sphere = new T.SphereGeometry(1, 28, 20);
	private cylinder = new T.CylinderGeometry(1, 1, 1, 28);
	private block = new T.BoxGeometry();
	private band = headband();
	private ink = finish(0x242529);
	private blue = finish(0x1955fa);
	private white = new T.MeshBasicMaterial({ color: 0xffffff });
	private metal = finish(0x9399a3);
	private rubber = finish(0x4c5260);
	private cursor = 0;

	reset() {
		this.cursor = 0;
	}

	private part(shape: T.BufferGeometry, material: T.Material, center: Point, size: Point, direction = y) {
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
		this.part(this.cylinder, material, mix(a, b, 0.5), v(r, a.distanceTo(b), r), b.clone().sub(a).normalize());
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
		this.part(this.block, this.rubber, mix(a, b, 0.5), v(width, a.distanceTo(b), thickness), b.clone().sub(a).normalize());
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
		for (const side of sides) this.rail(along(handle, x, side * 0.106), along(center, x, side * 0.07), 0.017);
	}

	torso(
		hip: Point, up: Point, headUp: Point, right: Point, time: number,
		lower: Point, shoulder: Point, supportedHead: boolean
	) {
		const segment = (start: Point, axis: Point, length: number) => {
			const orientation = new T.Quaternion().setFromRotationMatrix(
				new T.Matrix4().makeBasis(right, axis, right.clone().cross(axis))
			);
			const torso = this.part(this.cylinder, this.ink, along(start, axis, length / 2), v(0.164, length, 0.126));
			torso.quaternion.copy(orientation);
			for (const h of [0, length]) {
				this.part(this.sphere, this.ink, along(start, axis, h), v(0.164, 0.15, 0.126)).quaternion.copy(orientation);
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
		const head = along(along(along(shoulder, supportedHead ? headUp : up, 0.141), headUp, 0.147), face, 0.014);
		this.capsule(shoulder, head, 0.057);
		const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(headRight, headUp, face));
		const faceMesh = this.part(this.sphere, this.ink, head, v(0.142, 0.148, 0.141));
		faceMesh.name = 'head';
		faceMesh.quaternion.copy(rotation);
		this.part(this.band, this.blue, head, v(1, 1, 1)).quaternion.copy(rotation);
		const blink = Math.min(1, Math.abs(time - 0.963) / 0.021);
		for (const side of sides) {
			const eye = v(side * 0.05, -0.019, 0.133).applyQuaternion(rotation).add(head);
			this.part(this.sphere, this.white, eye, v(0.016, 0.004 + 0.028 * blink, 0.008))
				.quaternion.copy(rotation).multiply(new T.Quaternion().setFromAxisAngle(y, side * 0.36));
		}
	}

	arm(shoulder: Point, elbow: Point, hand: Point) {
		this.capsule(shoulder, elbow, 0.065);
		this.capsule(elbow, hand, 0.061);
	}

	leg(hip: Point, knee: Point, ankle: Point, toe: Point) {
		this.capsule(hip, knee, 0.08);
		this.capsule(knee, ankle, 0.069);
		this.capsule(along(ankle, toe, -0.023), along(ankle, toe, 0.155), 0.066, this.blue);
	}

	dispose() {
		for (const item of [this.sphere, this.cylinder, this.block, this.band, this.ink, this.white, this.blue, this.metal, this.rubber]) item.dispose();
	}
}
