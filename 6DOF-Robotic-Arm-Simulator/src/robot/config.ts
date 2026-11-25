import type { DHParameter } from '../kinematics/dh';

export const ROBOT_NAME = 'Generic 6R Educational Arm';

// Illustrative standard-DH parameters. Dimensions are metres; angles are radians.
// These parameters define the mathematical robot and should be calibrated if
// the model is later replaced with a specific CAD robot.
export const DEFAULT_DH: DHParameter[] = [
  { thetaOffset: 0, d: 0.32, a: 0.00, alpha: Math.PI / 2, min: -Math.PI, max: Math.PI },
  { thetaOffset: 0, d: 0.00, a: 0.28, alpha: 0, min: -2.2, max: 2.2 },
  { thetaOffset: 0, d: 0.00, a: 0.24, alpha: 0, min: -2.5, max: 2.5 },
  { thetaOffset: 0, d: 0.12, a: 0.00, alpha: Math.PI / 2, min: -Math.PI, max: Math.PI },
  { thetaOffset: 0, d: 0.10, a: 0.00, alpha: -Math.PI / 2, min: -2.4, max: 2.4 },
  { thetaOffset: 0, d: 0.08, a: 0.00, alpha: 0, min: -Math.PI, max: Math.PI }
];

export const INITIAL_JOINTS = [0, -0.55, 1.05, 0, 0.55, 0];
