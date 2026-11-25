import * as THREE from 'three';
import './styles.css';
import { mountUI } from './components/ui';
import { DEFAULT_DH, INITIAL_JOINTS, ROBOT_NAME } from './robot/config';
import type { DHParameter } from './kinematics/dh';
import { forwardKinematics } from './kinematics/forwardKinematics';
import { inverseKinematics } from './kinematics/inverseKinematics';
import { matrixPosition, matrixQuaternion } from './kinematics/matrix';
import { createRobotVisual } from './robot/model';
import { Viewport } from './visualization/scene';
import { createWorkspacePoints } from './visualization/workspace';
import { interpolateJointPath } from './trajectory/planner';

const app = document.querySelector<HTMLElement>('#app')!;
mountUI(app);
document.title = ROBOT_NAME;

let dh: DHParameter[] = DEFAULT_DH.map(p => ({ ...p }));
let joints = INITIAL_JOINTS.slice();
let positionOnly = true;
let workspace: THREE.Points | null = null;
let trajectory: number[][] = [];
let isPlaying = false;
let playbackStart = 0;
let segmentIndex = 0;
let segmentStart = 0;
let animationFrame = 0;

const viewportElement = document.querySelector<HTMLElement>('#viewport')!;
const viewport = new Viewport(viewportElement);
const robot = createRobotVisual(dh) as ReturnType<typeof createRobotVisual> & { rebuild: (q: number[]) => void };
viewport.addRobot(robot);
robot.rebuild(joints);

const targetMarker = new THREE.Mesh(
  new THREE.SphereGeometry(0.025, 20, 16),
  new THREE.MeshStandardMaterial({ color: 0xffb45e, emissive: 0x6b3510, emissiveIntensity: 0.5 })
);
viewport.scene.add(targetMarker);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const radians = (degrees: number) => degrees * Math.PI / 180;
const degrees = (radiansValue: number) => radiansValue * 180 / Math.PI;
const fmt = (value: number, digits = 3) => Number.isFinite(value) ? value.toFixed(digits) : '—';

function updateRobot(): void {
  robot.rebuild(joints);
  const fk = forwardKinematics(joints, dh);
  const p = matrixPosition(fk.endEffector);
  $('readX').textContent = fmt(p.x);
  $('readY').textContent = fmt(p.y);
  $('readZ').textContent = fmt(p.z);
  $('readError').textContent = '—';
  joints.forEach((q, i) => {
    const slider = $<HTMLInputElement>(`joint${i}`);
    slider.value = String(degrees(q));
    $<HTMLOutputElement>(`jointValue${i}`).textContent = `${fmt(degrees(q), 1)}°`;
  });
}

function setStatus(message: string, type: 'neutral' | 'success' | 'error' = 'neutral'): void {
  const status = $('ikStatus');
  status.className = `status-card ${type}`;
  status.textContent = message;
}

function makeDHTable(): void {
  const body = $('dhTableBody');
  body.innerHTML = '';
  dh.forEach((p, i) => {
    const row = document.createElement('tr');
    const values = [i + 1, degrees(p.thetaOffset), p.d, p.a, degrees(p.alpha)];
    row.innerHTML = `<td>${i + 1}</td>` + values.slice(1).map((value, j) =>
      `<td><input data-row="${i}" data-col="${j}" type="number" step="${j === 0 || j === 3 ? 1 : 0.01}" value="${Number(value).toFixed(j === 0 || j === 3 ? 1 : 3)}"></td>`
    ).join('');
    body.appendChild(row);
  });
}

function readTarget(): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
  const position = new THREE.Vector3(
    Number($<HTMLInputElement>('targetX').value),
    Number($<HTMLInputElement>('targetY').value),
    Number($<HTMLInputElement>('targetZ').value)
  );
  const euler = new THREE.Euler(
    radians(Number($<HTMLInputElement>('targetRoll').value)),
    radians(Number($<HTMLInputElement>('targetPitch').value)),
    radians(Number($<HTMLInputElement>('targetYaw').value)),
    'XYZ'
  );
  return { position, quaternion: new THREE.Quaternion().setFromEuler(euler) };
}

function updateTargetMarker(): void {
  const { position } = readTarget();
  targetMarker.position.copy(position);
}

function renderWaypoints(): void {
  const list = $('waypointList');
  list.innerHTML = '';
  if (!trajectory.length) {
    list.innerHTML = '<span class="helper-text">Save joint poses to create a path.</span>';
    return;
  }
  trajectory.forEach((pose, i) => {
    const item = document.createElement('div');
    item.className = 'waypoint';
    item.textContent = `P${i + 1}  ·  ${pose.map(q => `${degrees(q).toFixed(0)}°`).join(' / ')}`;
    list.appendChild(item);
  });
}

function animateTrajectory(now: number): void {
  if (!isPlaying) return;
  if (trajectory.length < 2) { isPlaying = false; return; }
  if (!playbackStart) playbackStart = now;
  const duration = Math.max(0.5, Number($<HTMLInputElement>('durationInput').value)) * 1000;
  const elapsed = now - playbackStart;
  const totalSegments = trajectory.length - 1;
  const segmentDuration = duration / totalSegments;
  segmentIndex = Math.min(totalSegments - 1, Math.floor(elapsed / segmentDuration));
  const t = (elapsed % segmentDuration) / segmentDuration;
  joints = interpolateJointPath(trajectory[segmentIndex], trajectory[segmentIndex + 1], t);
  updateRobot();
  if (elapsed >= duration) {
    joints = trajectory[trajectory.length - 1].slice();
    updateRobot();
    isPlaying = false;
    playbackStart = 0;
    setStatus('Trajectory completed.', 'success');
    return;
  }
  animationFrame = requestAnimationFrame(animateTrajectory);
}

for (let i = 0; i < 6; i++) {
  $<HTMLInputElement>(`joint${i}`).addEventListener('input', event => {
    isPlaying = false;
    joints[i] = radians(Number((event.target as HTMLInputElement).value));
    updateRobot();
  });
}

$('zeroBtn').addEventListener('click', () => { isPlaying = false; joints = Array(6).fill(0); updateRobot(); });
$('homeBtn').addEventListener('click', () => { isPlaying = false; joints = INITIAL_JOINTS.slice(); updateRobot(); });
$('framesToggle').addEventListener('change', event => {
  robot.framesGroup.visible = (event.target as HTMLInputElement).checked;
});
$('workspaceToggle').addEventListener('change', event => {
  const visible = (event.target as HTMLInputElement).checked;
  if (visible && !workspace) {
    workspace = createWorkspacePoints(dh, 1600);
    viewport.scene.add(workspace);
  }
  if (workspace) workspace.visible = visible;
});
$('resetCameraBtn').addEventListener('click', () => {
  viewport.camera.position.set(1.7, 1.45, 2.25);
  viewport.controls.target.set(0, 0.45, 0);
  viewport.controls.update();
});
$('themeBtn').addEventListener('click', () => document.body.classList.toggle('light'));

$('positionMode').addEventListener('click', () => {
  positionOnly = true;
  $('positionMode').classList.add('active');
  $('poseMode').classList.remove('active');
  $('orientationFields').classList.add('disabled-fields');
});
$('poseMode').addEventListener('click', () => {
  positionOnly = false;
  $('poseMode').classList.add('active');
  $('positionMode').classList.remove('active');
  $('orientationFields').classList.remove('disabled-fields');
});

['targetX', 'targetY', 'targetZ', 'targetRoll', 'targetPitch', 'targetYaw'].forEach(id => {
  $(id).addEventListener('input', updateTargetMarker);
});

$('solveBtn').addEventListener('click', () => {
  const target = readTarget();
  targetMarker.position.copy(target.position);
  const result = inverseKinematics(joints, dh, target.position, target.quaternion, {
    positionOnly,
    maxIterations: 220,
    positionTolerance: 0.003,
    orientationTolerance: 0.04,
    damping: 0.07
  });
  joints = result.joints;
  updateRobot();
  $('readError').textContent = fmt(result.positionError, 4);
  setStatus(
    `${result.success ? 'Converged' : 'Not converged'} · ${result.iterations} iterations · position error ${fmt(result.positionError * 1000, 2)} mm · orientation error ${fmt(degrees(result.orientationError), 2)}° · ${result.message}`,
    result.success ? 'success' : 'error'
  );
});

$('dhToggle').addEventListener('click', () => {
  const panel = $('dhPanel');
  panel.classList.toggle('hidden');
  $('dhToggle').textContent = panel.classList.contains('hidden') ? 'Show table' : 'Hide table';
});
makeDHTable();

$('applyDHBtn').addEventListener('click', () => {
  const inputs = $('dhTableBody').querySelectorAll<HTMLInputElement>('input');
  inputs.forEach(input => {
    const row = Number(input.dataset.row);
    const col = Number(input.dataset.col);
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    if (col === 0) dh[row].thetaOffset = radians(value);
    if (col === 1) dh[row].d = value;
    if (col === 2) dh[row].a = value;
    if (col === 3) dh[row].alpha = radians(value);
  });
  if (workspace) {
    viewport.scene.remove(workspace);
    workspace.geometry.dispose();
    (workspace.material as THREE.Material).dispose();
    workspace = null;
    $('workspaceToggle').checked = false;
  }
  robot.rebuild(joints);
  setStatus('DH parameters applied. Re-check the robot geometry and IK behavior.', 'success');
});

$('addWaypointBtn').addEventListener('click', () => {
  trajectory.push(joints.slice());
  renderWaypoints();
});
$('clearWaypointsBtn').addEventListener('click', () => {
  isPlaying = false;
  trajectory = [];
  renderWaypoints();
});
$('playTrajectoryBtn').addEventListener('click', () => {
  if (trajectory.length < 2) {
    setStatus('Save at least two joint poses before playing a trajectory.', 'error');
    return;
  }
  isPlaying = true;
  playbackStart = 0;
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(animateTrajectory);
});

function renderLoop(): void {
  viewport.render();
  requestAnimationFrame(renderLoop);
}
updateRobot();
updateTargetMarker();
renderWaypoints();
renderLoop();

window.addEventListener('beforeunload', () => viewport.dispose());
