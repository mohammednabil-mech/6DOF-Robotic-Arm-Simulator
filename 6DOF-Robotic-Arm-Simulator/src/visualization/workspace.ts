import * as THREE from 'three';
import type { DHParameter } from '../kinematics/dh';
import { forwardKinematics } from '../kinematics/forwardKinematics';
import { matrixPosition } from '../kinematics/matrix';

export function createWorkspacePoints(dh: DHParameter[], samples = 1200): THREE.Points {
  const positions: number[] = [];
  for (let i = 0; i < samples; i++) {
    const joints = dh.map(p => THREE.MathUtils.lerp(p.min, p.max, Math.random()));
    const p = matrixPosition(forwardKinematics(joints, dh).endEffector);
    positions.push(p.x, p.y, p.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0x45c7bd, size: 0.012, transparent: true, opacity: 0.48 });
  const points = new THREE.Points(geometry, material);
  points.name = 'Approximate workspace samples';
  return points;
}
