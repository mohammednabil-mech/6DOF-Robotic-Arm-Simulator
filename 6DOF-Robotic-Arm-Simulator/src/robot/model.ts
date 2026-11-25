import * as THREE from 'three';
import type { DHParameter } from '../kinematics/dh';
import { forwardKinematics } from '../kinematics/forwardKinematics';
import { toThreeMatrix } from '../kinematics/matrix';

export interface RobotVisual {
  group: THREE.Group;
  jointPivots: THREE.Group[];
  linkMeshes: THREE.Mesh[];
  framesGroup: THREE.Group;
  tool: THREE.Mesh;
  rebuild: (joints: number[]) => void;
}

function cylinderBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 24), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createRobotVisual(dh: DHParameter[]): RobotVisual {
  const group = new THREE.Group();
  const jointPivots: THREE.Group[] = [];
  const linkMeshes: THREE.Mesh[] = [];
  const framesGroup = new THREE.Group();

  const dark = new THREE.MeshStandardMaterial({ color: 0x26364a, metalness: 0.55, roughness: 0.34 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x16a6a1, metalness: 0.45, roughness: 0.3 });
  const jointMat = new THREE.MeshStandardMaterial({ color: 0xe4edf5, metalness: 0.65, roughness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.12, 48), dark);
  base.position.y = 0.06;
  base.castShadow = true;
  group.add(base);

  for (let i = 0; i < 6; i++) {
    const pivot = new THREE.Group();
    group.add(pivot);
    jointPivots.push(pivot);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.09 : 0.065, 24, 18), jointMat);
    joint.castShadow = true;
    pivot.add(joint);

    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 20), accent);
    axis.rotation.z = Math.PI / 2;
    pivot.add(axis);
  }

  const tool = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 24), accent);
  tool.rotation.x = Math.PI / 2;
  group.add(tool);

  const frameAxes: THREE.AxesHelper[] = [];
  for (let i = 0; i <= 6; i++) {
    const axes = new THREE.AxesHelper(0.12);
    framesGroup.add(axes);
    frameAxes.push(axes);
  }
  group.add(framesGroup);

  // Store materials on meshes; links are rebuilt from the DH frame positions.
  const rebuild = (joints: number[]) => {
    for (const mesh of linkMeshes) group.remove(mesh);
    linkMeshes.length = 0;
    const fk = forwardKinematics(joints, dh);
    const points = fk.frames.map(frame => {
      const m = toThreeMatrix(frame);
      const p = new THREE.Vector3();
      m.decompose(p, new THREE.Quaternion(), new THREE.Vector3());
      return p;
    });
    for (let i = 0; i < 6; i++) {
      const link = cylinderBetween(points[i], points[i + 1], i < 3 ? 0.055 : 0.035, i < 3 ? dark : accent);
      group.add(link);
      linkMeshes.push(link);
      const frame = toThreeMatrix(fk.frames[i]);
      jointPivots[i].position.setFromMatrixPosition(frame);
      jointPivots[i].quaternion.setFromRotationMatrix(frame);
      frameAxes[i].position.copy(points[i]);
      frameAxes[i].quaternion.setFromRotationMatrix(frame);
    }
    const end = toThreeMatrix(fk.endEffector);
    tool.position.setFromMatrixPosition(end);
    tool.quaternion.setFromRotationMatrix(end);
    frameAxes[6].position.copy(points[6]);
    frameAxes[6].quaternion.setFromRotationMatrix(end);
  };

  return { group, jointPivots, linkMeshes, framesGroup, tool, rebuild };
}
