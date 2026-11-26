
import * as THREE from 'three';
import type { DHParameter } from '../kinematics/dh';
import { forwardKinematics } from '../kinematics/forwardKinematics';
import { toThreeMatrix } from '../kinematics/matrix';

export interface RobotVisual {
  group: THREE.Group;
  jointPivots: THREE.Group[];
  linkMeshes: THREE.Mesh[];
  framesGroup: THREE.Group;
  tool: THREE.Group;
  rebuild: (joints: number[]) => void;
}

const ARM_HEIGHT_OFFSET = 0.28;

function material(
  color: number,
  metalness = 0.5,
  roughness = 0.3
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness
  });
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  mat: THREE.Material,
  position = new THREE.Vector3()
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.copy(position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function cylinderBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const direction = new THREE.Vector3().subVectors(b, a);

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radius,
      radius * 1.12,
      direction.length(),
      40
    ),
    mat
  );

  mesh.position.copy(a).add(b).multiplyScalar(0.5);

  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

// =====================================
// INDUSTRIAL ROBOT BASE
// =====================================

function createRobotBase(
  dark: THREE.Material,
  silver: THREE.Material,
  accent: THREE.Material
): THREE.Group {
  const base = new THREE.Group();

  // Bottom mounting plate.
  addMesh(
    base,
    new THREE.CylinderGeometry(0.24, 0.25, 0.045, 64),
    dark,
    new THREE.Vector3(0, -0.255, 0)
  );

  // Mounting plate ring.
  const plateRing = addMesh(
    base,
    new THREE.TorusGeometry(0.225, 0.009, 12, 64),
    silver,
    new THREE.Vector3(0, -0.23, 0)
  );

  plateRing.rotation.x = Math.PI / 2;

  // Mounting bolts.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;

    addMesh(
      base,
      new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12),
      silver,
      new THREE.Vector3(
        Math.cos(angle) * 0.205,
        -0.227,
        Math.sin(angle) * 0.205
      )
    );
  }

  // Fixed pedestal.
  addMesh(
    base,
    new THREE.CylinderGeometry(0.18, 0.205, 0.18, 64),
    dark,
    new THREE.Vector3(0, -0.14, 0)
  );

  // Pedestal collar.
  addMesh(
    base,
    new THREE.CylinderGeometry(0.185, 0.185, 0.025, 64),
    silver,
    new THREE.Vector3(0, -0.035, 0)
  );

  // Fixed rotary bearing housing.
  addMesh(
    base,
    new THREE.CylinderGeometry(0.175, 0.175, 0.045, 64),
    dark,
    new THREE.Vector3(0, -0.005, 0)
  );

  // Turquoise bearing ring.
  const rotaryRing = addMesh(
    base,
    new THREE.TorusGeometry(0.16, 0.012, 16, 64),
    accent,
    new THREE.Vector3(0, 0.022, 0)
  );

  rotaryRing.rotation.x = Math.PI / 2;

  // Bearing top surface.
  addMesh(
    base,
    new THREE.CylinderGeometry(0.13, 0.15, 0.025, 64),
    silver,
    new THREE.Vector3(0, 0.027, 0)
  );

  // Bearing bolts.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;

    addMesh(
      base,
      new THREE.SphereGeometry(0.008, 12, 12),
      dark,
      new THREE.Vector3(
        Math.cos(angle) * 0.14,
        0.043,
        Math.sin(angle) * 0.14
      )
    );
  }

  return base;
}

// =====================================
// JOINT 1: INDUSTRIAL ROTARY ASSEMBLY
// =====================================

function createBaseRotaryJoint(
  dark: THREE.Material,
  silver: THREE.Material,
  accent: THREE.Material
): THREE.Group {
  const joint = new THREE.Group();

  // Lower rotating flange.
  addMesh(
    joint,
    new THREE.CylinderGeometry(0.155, 0.155, 0.035, 64),
    silver,
    new THREE.Vector3(0, 0.045, 0)
  );

  // Turquoise bearing seal.
  const lowerRing = addMesh(
    joint,
    new THREE.TorusGeometry(0.15, 0.009, 12, 64),
    accent,
    new THREE.Vector3(0, 0.065, 0)
  );

  // The torus is horizontal.
  // No rotation is required.

  // Main gearbox turret.
  addMesh(
    joint,
    new THREE.CylinderGeometry(0.135, 0.155, 0.115, 64),
    dark,
    new THREE.Vector3(0, 0.135, 0)
  );

  // Upper gearbox cover.
  addMesh(
    joint,
    new THREE.CylinderGeometry(0.145, 0.145, 0.025, 64),
    silver,
    new THREE.Vector3(0, 0.205, 0)
  );

  // Upper turquoise sealing ring.
  addMesh(
    joint,
    new THREE.TorusGeometry(0.135, 0.008, 12, 64),
    accent,
    new THREE.Vector3(0, 0.22, 0)
  );

  // Upper mounting platform.
  addMesh(
    joint,
    new THREE.CylinderGeometry(0.115, 0.125, 0.025, 48),
    dark,
    new THREE.Vector3(0, 0.23, 0)
  );

  // Gearbox side reinforcement ribs.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;

    const rib = addMesh(
      joint,
      new THREE.BoxGeometry(0.018, 0.075, 0.025),
      silver,
      new THREE.Vector3(
        Math.cos(angle) * 0.139,
        0.135,
        Math.sin(angle) * 0.139
      )
    );

    rib.rotation.y = -angle;
  }

  // Visible gearbox bolts.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;

    addMesh(
      joint,
      new THREE.CylinderGeometry(0.006, 0.006, 0.008, 12),
      silver,
      new THREE.Vector3(
        Math.cos(angle) * 0.125,
        0.22,
        Math.sin(angle) * 0.125
      )
    );
  }

  // =====================================
  // SIDE-MOUNTED SERVO MOTOR
  // =====================================

  const motor = new THREE.Group();

  // Motor body.
  const motorBody = addMesh(
    motor,
    new THREE.CylinderGeometry(0.048, 0.048, 0.115, 40),
    dark
  );

  // Motor cylinder axis along X.
  motorBody.rotation.z = Math.PI / 2;

  // Rear motor cap.
  const rearCap = addMesh(
    motor,
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 40),
    silver,
    new THREE.Vector3(-0.065, 0, 0)
  );

  rearCap.rotation.z = Math.PI / 2;

  // Front motor cap.
  const frontCap = addMesh(
    motor,
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 40),
    silver,
    new THREE.Vector3(0.065, 0, 0)
  );

  frontCap.rotation.z = Math.PI / 2;

  // Motor turquoise band.
  const motorBand = addMesh(
    motor,
    new THREE.TorusGeometry(0.049, 0.006, 12, 32),
    accent,
    new THREE.Vector3(0.025, 0, 0)
  );

  motorBand.rotation.y = Math.PI / 2;

  // Motor output shaft.
  const shaft = addMesh(
    motor,
    new THREE.CylinderGeometry(0.015, 0.015, 0.045, 24),
    silver,
    new THREE.Vector3(0.09, 0, 0)
  );

  shaft.rotation.z = Math.PI / 2;

  // Motor mounting bracket.
  addMesh(
    motor,
    new THREE.BoxGeometry(0.075, 0.09, 0.085),
    silver,
    new THREE.Vector3(-0.025, -0.075, 0)
  );

  // Mount motor on the side of the turret.
  motor.position.set(0.145, 0.12, 0);

  joint.add(motor);

  return joint;
}

// =====================================
// OTHER INDUSTRIAL JOINT HOUSINGS
// =====================================

function createJointHousing(
  index: number,
  dark: THREE.Material,
  silver: THREE.Material,
  accent: THREE.Material
): THREE.Group {

  // Joint 1 uses the dedicated rotary assembly.
  if (index === 0) {
    return createBaseRotaryJoint(dark, silver, accent);
  }

  const joint = new THREE.Group();

  const isWrist = index >= 3;

  const radius =
    index === 1 ? 0.12 :
    index === 2 ? 0.105 :
    0.065;

  const depth = isWrist ? 0.075 : 0.11;

  const housing = addMesh(
    joint,
    new THREE.CylinderGeometry(radius, radius, depth, 48),
    dark
  );

  housing.rotation.x = Math.PI / 2;

  const front = addMesh(
    joint,
    new THREE.CylinderGeometry(
      radius * 0.78,
      radius * 0.78,
      0.018,
      40
    ),
    silver,
    new THREE.Vector3(0, 0, depth / 2 + 0.009)
  );

  front.rotation.x = Math.PI / 2;

  const ring = addMesh(
    joint,
    new THREE.TorusGeometry(
      radius * 0.87,
      isWrist ? 0.007 : 0.012,
      12,
      40
    ),
    accent,
    new THREE.Vector3(0, 0, depth / 2 + 0.02)
  );

  ring.rotation.x = Math.PI / 2;

  const cap = addMesh(
    joint,
    new THREE.CylinderGeometry(
      radius * 0.34,
      radius * 0.34,
      0.025,
      32
    ),
    dark,
    new THREE.Vector3(0, 0, depth / 2 + 0.025)
  );

  cap.rotation.x = Math.PI / 2;

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;

    const bolt = addMesh(
      joint,
      new THREE.CylinderGeometry(0.005, 0.005, 0.008, 12),
      silver,
      new THREE.Vector3(
        Math.cos(angle) * radius * 0.62,
        Math.sin(angle) * radius * 0.62,
        depth / 2 + 0.019
      )
    );

    bolt.rotation.x = Math.PI / 2;
  }

  return joint;
}

// =====================================
// LINK DETAILS
// =====================================

function createLinkDetails(
  group: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  index: number,
  accent: THREE.Material
): THREE.Mesh | null {

  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();

  if (length < 0.08) return null;

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(
      index < 3 ? 0.063 : 0.041,
      index < 3 ? 0.063 : 0.041,
      0.025,
      32
    ),
    accent
  );

  collar.position
    .copy(a)
    .add(direction.clone().normalize().multiplyScalar(0.055));

  collar.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize()
  );

  collar.castShadow = true;
  collar.receiveShadow = true;

  group.add(collar);

  return collar;
}

// =====================================
// MAIN ROBOT
// =====================================

export function createRobotVisual(dh: DHParameter[]): RobotVisual {

  const group = new THREE.Group();

  const jointPivots: THREE.Group[] = [];
  const linkMeshes: THREE.Mesh[] = [];
  const dynamicMeshes: THREE.Mesh[] = [];

  const framesGroup = new THREE.Group();

  const dark = material(0x26364a, 0.75, 0.27);
  const accent = material(0x16a6a1, 0.65, 0.24);
  const silver = material(0xc4cdd6, 0.85, 0.2);
  const light = material(0xe4edf5, 0.7, 0.25);

  // Fixed robot base.
  const robotBase = createRobotBase(dark, silver, accent);
  group.add(robotBase);

  // Six joints.
  for (let i = 0; i < 6; i++) {

    const pivot = new THREE.Group();

    const housing = createJointHousing(
      i,
      dark,
      silver,
      accent
    );

    pivot.add(housing);

    // Shoulder and elbow reinforcement.
    if (i === 1 || i === 2) {
      const reinforcement = addMesh(
        pivot,
        new THREE.TorusGeometry(0.09, 0.012, 12, 40),
        light
      );

      reinforcement.rotation.x = Math.PI / 2;
    }

    // Wrist connectors.
    if (i >= 3) {
      const connector = addMesh(
        pivot,
        new THREE.CylinderGeometry(0.035, 0.035, 0.055, 32),
        accent,
        new THREE.Vector3(0, 0, 0.065)
      );

      connector.rotation.x = Math.PI / 2;
    }

    group.add(pivot);
    jointPivots.push(pivot);
  }

  // =====================================
  // PARALLEL-JAW GRIPPER
  // =====================================

  const tool = new THREE.Group();

  addMesh(
    tool,
    new THREE.CylinderGeometry(0.065, 0.065, 0.025, 40),
    dark,
    new THREE.Vector3(0, 0, 0.015)
  );

  addMesh(
    tool,
    new THREE.BoxGeometry(0.13, 0.075, 0.075),
    dark,
    new THREE.Vector3(0, 0, 0.075)
  );

  addMesh(
    tool,
    new THREE.BoxGeometry(0.09, 0.055, 0.012),
    accent,
    new THREE.Vector3(0, 0, 0.119)
  );

  for (const side of [-1, 1]) {

    addMesh(
      tool,
      new THREE.BoxGeometry(0.025, 0.035, 0.13),
      accent,
      new THREE.Vector3(side * 0.055, 0, 0.16)
    );

    addMesh(
      tool,
      new THREE.BoxGeometry(0.027, 0.04, 0.035),
      silver,
      new THREE.Vector3(side * 0.055, 0, 0.225)
    );
  }

  group.add(tool);

  // =====================================
  // COORDINATE FRAMES
  // =====================================

  const frameAxes: THREE.AxesHelper[] = [];

  for (let i = 0; i <= 6; i++) {
    const axes = new THREE.AxesHelper(0.12);

    framesGroup.add(axes);
    frameAxes.push(axes);
  }

  group.add(framesGroup);

  // =====================================
  // FORWARD KINEMATICS / REBUILD
  // =====================================

  const rebuild = (joints: number[]) => {

    // Remove previous dynamic links and collars.
    for (const mesh of dynamicMeshes) {
      group.remove(mesh);
      mesh.geometry.dispose();
    }

    dynamicMeshes.length = 0;
    linkMeshes.length = 0;

    const fk = forwardKinematics(joints, dh);

    // Extract frame positions.
    const points = fk.frames.map(frame => {

      const matrix = toThreeMatrix(frame);
      const point = new THREE.Vector3();

      matrix.decompose(
        point,
        new THREE.Quaternion(),
        new THREE.Vector3()
      );

      point.y += ARM_HEIGHT_OFFSET;

      return point;
    });

    // Position the fixed base beneath Joint 1.
    if (points.length > 0) {
      robotBase.position.copy(points[0]);
    }

    // Rebuild six links and update joints.
    for (let i = 0; i < 6; i++) {

      const link = cylinderBetween(
        points[i],
        points[i + 1],
        i < 3 ? 0.055 : 0.035,
        i < 3 ? dark : accent
      );

      group.add(link);

      linkMeshes.push(link);
      dynamicMeshes.push(link);

      // Decorative collar.
      const detail = createLinkDetails(
        group,
        points[i],
        points[i + 1],
        i,
        accent
      );

      if (detail) {
        dynamicMeshes.push(detail);
      }

      // Update joint position and orientation.
      const frame = toThreeMatrix(fk.frames[i]);

      jointPivots[i].position.copy(points[i]);
      jointPivots[i].quaternion.setFromRotationMatrix(frame);

      // Update coordinate axes.
      frameAxes[i].position.copy(points[i]);
      frameAxes[i].quaternion.setFromRotationMatrix(frame);
    }

    // Update end effector.
    const end = toThreeMatrix(fk.endEffector);

    tool.position.setFromMatrixPosition(end);
    tool.position.y += ARM_HEIGHT_OFFSET;
    tool.quaternion.setFromRotationMatrix(end);

    // Final coordinate frame.
    frameAxes[6].position.copy(points[6]);
    frameAxes[6].quaternion.setFromRotationMatrix(end);
  };

  return {
    group,
    jointPivots,
    linkMeshes,
    framesGroup,
    tool,
    rebuild
  };
}
