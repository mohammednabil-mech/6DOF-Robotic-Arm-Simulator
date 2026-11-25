import * as THREE from 'three';
import type { Matrix4Array } from '../kinematics/matrix';
import { toThreeMatrix } from '../kinematics/matrix';

export function updateFrameHelpers(helpers: THREE.AxesHelper[], frames: Matrix4Array[]): void {
  frames.forEach((frame, index) => {
    const helper = helpers[index];
    if (!helper) return;
    const matrix = toThreeMatrix(frame);
    helper.position.setFromMatrixPosition(matrix);
    helper.quaternion.setFromRotationMatrix(matrix);
  });
}
