import * as THREE from 'three';
import type { DHParameter } from './dh';
import { forwardKinematics } from './forwardKinematics';
import { matrixPosition, matrixQuaternion, rotationError, solveLinearSystem } from './matrix';

export interface IKOptions {
  positionOnly?: boolean;
  maxIterations?: number;
  positionTolerance?: number;
  orientationTolerance?: number;
  damping?: number;
  orientationWeight?: number;
}

export interface IKResult {
  success: boolean;
  joints: number[];
  iterations: number;
  positionError: number;
  orientationError: number;
  message: string;
}

function poseError(
  joints: number[],
  dh: DHParameter[],
  targetPosition: THREE.Vector3,
  targetQuaternion: THREE.Quaternion,
  positionOnly: boolean,
  orientationWeight: number
): number[] {
  const pose = forwardKinematics(joints, dh).endEffector;
  const p = matrixPosition(pose);
  const dp = targetPosition.clone().sub(p);
  if (positionOnly) return [dp.x, dp.y, dp.z];

  const dr = rotationError(matrixQuaternion(pose), targetQuaternion).multiplyScalar(orientationWeight);
  return [dp.x, dp.y, dp.z, dr.x, dr.y, dr.z];
}

function norm(values: number[]): number {
  return Math.sqrt(values.reduce((sum, v) => sum + v * v, 0));
}

export function inverseKinematics(
  initialJoints: number[],
  dh: DHParameter[],
  targetPosition: THREE.Vector3,
  targetQuaternion: THREE.Quaternion,
  options: IKOptions = {}
): IKResult {
  const positionOnly = options.positionOnly ?? false;
  const maxIterations = options.maxIterations ?? 180;
  const positionTolerance = options.positionTolerance ?? 0.002;
  const orientationTolerance = options.orientationTolerance ?? 0.025;
  const damping = options.damping ?? 0.08;
  const orientationWeight = options.orientationWeight ?? 0.35;

  const q = initialJoints.slice();
  const taskSize = positionOnly ? 3 : 6;
  const epsilon = 1e-5;

  for (let iteration = 0; iteration < maxIterations; iteration++) {
    const currentPose = forwardKinematics(q, dh).endEffector;
    const currentPosition = matrixPosition(currentPose);
    const positionDelta = targetPosition.clone().sub(currentPosition);
    const currentQuaternion = matrixQuaternion(currentPose);
    const orientDelta = rotationError(currentQuaternion, targetQuaternion);
    const posError = positionDelta.length();
    const rotError = orientDelta.length();

    if (posError <= positionTolerance && (positionOnly || rotError <= orientationTolerance)) {
      return {
        success: true, joints: q, iterations: iteration,
        positionError: posError, orientationError: rotError,
        message: 'Target reached within configured tolerances.'
      };
    }

    const error = poseError(q, dh, targetPosition, targetQuaternion, positionOnly, orientationWeight);
    const jacobian = Array.from({ length: taskSize }, () => Array(6).fill(0));

    for (let j = 0; j < 6; j++) {
      const perturbed = q.slice();
      perturbed[j] += epsilon;
      const nextError = poseError(perturbed, dh, targetPosition, targetQuaternion, positionOnly, orientationWeight);
      for (let r = 0; r < taskSize; r++) {
        // J is derivative of task-space error; negate it to obtain the pose Jacobian.
        jacobian[r][j] = (error[r] - nextError[r]) / epsilon;
      }
    }

    // Damped least squares: dq = J^T (J J^T + lambda^2 I)^-1 e
    const jjT = Array.from({ length: taskSize }, () => Array(taskSize).fill(0));
    for (let r = 0; r < taskSize; r++) {
      for (let c = 0; c < taskSize; c++) {
        for (let j = 0; j < 6; j++) jjT[r][c] += jacobian[r][j] * jacobian[c][j];
      }
      jjT[r][r] += damping * damping;
    }
    const solved = solveLinearSystem(jjT, error);
    if (!solved) break;

    const deltaQ = Array(6).fill(0);
    for (let j = 0; j < 6; j++) {
      for (let r = 0; r < taskSize; r++) deltaQ[j] += jacobian[r][j] * solved[r];
    }

    let maxStep = 0.12;
    const largest = Math.max(...deltaQ.map(Math.abs));
    const scale = largest > maxStep ? maxStep / largest : 1;
    for (let j = 0; j < 6; j++) {
      q[j] += deltaQ[j] * scale;
      q[j] = THREE.MathUtils.clamp(q[j], dh[j].min, dh[j].max);
    }
  }

  const finalPose = forwardKinematics(q, dh).endEffector;
  const pError = targetPosition.distanceTo(matrixPosition(finalPose));
  const rError = rotationError(matrixQuaternion(finalPose), targetQuaternion).length();
  return {
    success: pError <= positionTolerance && (positionOnly || rError <= orientationTolerance),
    joints: q,
    iterations: maxIterations,
    positionError: pError,
    orientationError: rError,
    message: 'Solver stopped. Try a closer initial pose, a different target, or position-only mode.'
  };
}
