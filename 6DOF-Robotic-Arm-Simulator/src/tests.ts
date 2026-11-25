// Lightweight manual math checks. Run through your browser console by importing
// this module during development, or adapt these into a test runner.
import * as THREE from 'three';
import { DEFAULT_DH, INITIAL_JOINTS } from './robot/config';
import { forwardKinematics } from './kinematics/forwardKinematics';
import { matrixPosition } from './kinematics/matrix';
import { inverseKinematics } from './kinematics/inverseKinematics';

export function runKinematicsSmokeTests(): void {
  const fk = forwardKinematics(INITIAL_JOINTS, DEFAULT_DH);
  const p = matrixPosition(fk.endEffector);
  console.assert(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), 'FK should return finite coordinates');

  const result = inverseKinematics(
    INITIAL_JOINTS,
    DEFAULT_DH,
    p,
    new THREE.Quaternion(),
    { positionOnly: true }
  );
  console.assert(result.success, 'IK should reproduce its own FK position');
}
