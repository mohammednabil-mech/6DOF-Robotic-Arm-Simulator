import type { DHParameter } from './dh';
import { chainDH } from './dh';
import type { Matrix4Array } from './matrix';

export interface FKResult {
  frames: Matrix4Array[];
  endEffector: Matrix4Array;
}

export function forwardKinematics(joints: number[], dh: DHParameter[]): FKResult {
  const frames = chainDH(joints, dh);
  return { frames, endEffector: frames[frames.length - 1] };
}
