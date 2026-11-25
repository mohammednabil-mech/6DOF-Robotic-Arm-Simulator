import type { Matrix4Array } from './matrix';
import { identity4, multiply4 } from './matrix';

export interface DHParameter {
  thetaOffset: number; // radians
  d: number;           // metres
  a: number;           // metres
  alpha: number;       // radians
  min: number;         // radians
  max: number;         // radians
}

export function standardDH(theta: number, d: number, a: number, alpha: number): Matrix4Array {
  const ct = Math.cos(theta), st = Math.sin(theta);
  const ca = Math.cos(alpha), sa = Math.sin(alpha);
  return [
    [ct, -st * ca, st * sa, a * ct],
    [st, ct * ca, -ct * sa, a * st],
    [0, sa, ca, d],
    [0, 0, 0, 1]
  ];
}

export function chainDH(joints: number[], params: DHParameter[]): Matrix4Array[] {
  const frames: Matrix4Array[] = [identity4()];
  let current = identity4();
  params.forEach((p, i) => {
    current = multiply4(current, standardDH(joints[i] + p.thetaOffset, p.d, p.a, p.alpha));
    frames.push(current);
  });
  return frames;
}
