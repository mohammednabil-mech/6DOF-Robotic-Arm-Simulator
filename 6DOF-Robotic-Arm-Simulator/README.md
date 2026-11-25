# 6-DOF Robotic Arm Simulator

A browser-based educational simulator built with TypeScript, Vite and Three.js.

## Requirements

- Node.js LTS (includes npm)
- Visual Studio Code (or another code editor)
- Internet connection for the first dependency installation

## Run locally

1. Extract this ZIP file.
2. Open the extracted `6DOF-Robotic-Arm-Simulator` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (normally `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

The production website is generated in the `dist/` folder.

## What is included

- Procedurally generated six-revolute-joint robot.
- Interactive Three.js viewport with orbit, pan and zoom.
- Six joint sliders and numeric angle inputs.
- Standard Denavit–Hartenberg forward-kinematics implementation.
- Damped least-squares numerical inverse kinematics.
- Position-only and full-pose IK modes.
- Editable standard DH parameters.
- Coordinate-frame visibility toggle.
- End-effector target marker.
- Joint-space trajectory playback between saved poses.
- Approximate workspace point sampling.
- Basic mathematical test script.

## Important engineering notes

This is a generic educational robot, not a model of a specific manufacturer's arm.
Its initial standard-DH parameters are illustrative and configurable. Before using
the simulator to represent a physical robot, replace the dimensions, joint offsets,
axis directions, joint limits and tool transform with verified values from that robot.

The IK implementation is numerical. It can converge to one solution from a given
initial configuration; it does not guarantee that all mathematically possible IK
solutions will be found. Singularities, joint limits and unreachable targets can
prevent convergence.

Angles are displayed in degrees but stored and calculated in radians.
Lengths are in metres. The DH convention is **standard DH**:

`A_i = RotZ(theta_i) * TransZ(d_i) * TransX(a_i) * RotX(alpha_i)`

The orientation inputs use roll-pitch-yaw in XYZ fixed-axis interpretation as
implemented by Three.js Euler order `XYZ`. For rigorous applications, verify
orientation conventions and frame definitions against your chosen robot.

## Folder structure

```text
src/
  components/
    ui.ts
  kinematics/
    dh.ts
    forwardKinematics.ts
    inverseKinematics.ts
    matrix.ts
  robot/
    config.ts
    model.ts
  trajectory/
    planner.ts
  visualization/
    scene.ts
    frames.ts
    workspace.ts
  styles.css
  main.ts
```

## Suggested next steps

1. Verify FK against hand-calculated test poses.
2. Calibrate the DH table to a specific robot geometry.
3. Add collision detection and self-collision checks.
4. Add Cartesian path interpolation and singularity handling.
5. Replace the procedural model with imported SolidWorks GLB/GLTF parts if desired.
6. Only after hardware-specific validation, consider communication with ROS 2 or a real controller.

This project is for education and simulation. It does not directly control physical machinery.
