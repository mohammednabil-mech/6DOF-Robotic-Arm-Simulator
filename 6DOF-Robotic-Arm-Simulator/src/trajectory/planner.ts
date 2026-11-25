export interface Waypoint {
  joints: number[];
  duration: number;
}

export function interpolateJointPath(from: number[], to: number[], t: number): number[] {
  const s = Math.max(0, Math.min(1, t));
  const smooth = s * s * (3 - 2 * s);
  return from.map((value, i) => value + (to[i] - value) * smooth);
}
