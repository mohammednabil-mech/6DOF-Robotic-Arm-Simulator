import * as THREE from 'three';

export type Matrix4Array = number[][];

export function identity4(): Matrix4Array {
  return [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 0, 0, 1]
  ];
}

export function multiply4(a: Matrix4Array, b: Matrix4Array): Matrix4Array {
  const out = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      for (let k = 0; k < 4; k++) out[r][c] += a[r][k] * b[k][c];
    }
  }
  return out;
}

export function toThreeMatrix(m: Matrix4Array): THREE.Matrix4 {
  const result = new THREE.Matrix4();
  result.set(
    m[0][0], m[0][1], m[0][2], m[0][3],
    m[1][0], m[1][1], m[1][2], m[1][3],
    m[2][0], m[2][1], m[2][2], m[2][3],
    m[3][0], m[3][1], m[3][2], m[3][3]
  );
  return result;
}

export function matrixPosition(m: Matrix4Array): THREE.Vector3 {
  return new THREE.Vector3(m[0][3], m[1][3], m[2][3]);
}

export function matrixQuaternion(m: Matrix4Array): THREE.Quaternion {
  const quaternion = new THREE.Quaternion();
  toThreeMatrix(m).decompose(new THREE.Vector3(), quaternion, new THREE.Vector3());
  return quaternion;
}

export function rotationError(current: THREE.Quaternion, target: THREE.Quaternion): THREE.Vector3 {
  const delta = target.clone().multiply(current.clone().invert()).normalize();
  const angle = 2 * Math.acos(THREE.MathUtils.clamp(delta.w, -1, 1));
  const s = Math.sqrt(Math.max(0, 1 - delta.w * delta.w));
  if (s < 1e-8 || angle < 1e-8) return new THREE.Vector3();
  return new THREE.Vector3(delta.x / s, delta.y / s, delta.z / s).multiplyScalar(angle);
}

export function solveLinearSystem(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const divisor = m[col][col];
    for (let c = col; c <= n; c++) m[col][c] /= divisor;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = m[r][col];
      for (let c = col; c <= n; c++) m[r][c] -= factor * m[col][c];
    }
  }
  return m.map(row => row[n]);
}
