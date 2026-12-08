export type Vec3 = [number, number, number];
export type Mat3 = [Vec3, Vec3, Vec3];

export const DEG = Math.PI / 180;
export const ASEC = DEG / 3600;
export const TAU = 2 * Math.PI;

/** Normalise an angle in degrees to [0, 360). */
export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Normalise an angle in radians to [0, 2π). */
export function normTau(rad: number): number {
  const r = rad % TAU;
  return r < 0 ? r + TAU : r;
}

/** Signed difference a − b in degrees, in (−180, 180]. */
export function angleDiff(a: number, b: number): number {
  let d = norm360(a - b);
  if (d > 180) d -= 360;
  return d;
}

// Rotation matrices follow the SOFA convention: R_n(θ) rotates the
// coordinate axes (not the vector) by +θ about axis n.
export function rotX(t: number): Mat3 {
  const c = Math.cos(t), s = Math.sin(t);
  return [[1, 0, 0], [0, c, s], [0, -s, c]];
}
export function rotZ(t: number): Mat3 {
  const c = Math.cos(t), s = Math.sin(t);
  return [[c, s, 0], [-s, c, 0], [0, 0, 1]];
}

export function mul(a: Mat3, b: Mat3): Mat3 {
  const r: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      r[i]![j] = a[i]![0]! * b[0]![j]! + a[i]![1]! * b[1]![j]! + a[i]![2]! * b[2]![j]!;
  return r as Mat3;
}

export function apply(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: Vec3): number => Math.sqrt(dot(a, a));
