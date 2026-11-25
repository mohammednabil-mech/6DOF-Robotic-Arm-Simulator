export function mountUI(root: HTMLElement): void {
  root.innerHTML = `
    <header class="topbar">
      <div class="brand-mark">6<span>R</span></div>
      <div class="brand-copy"><strong>ROBOTICS LAB</strong><small>6-DOF ARM SIMULATOR</small></div>
      <div class="top-status"><span class="status-dot"></span> SIMULATION READY</div>
      <button id="themeBtn" class="ghost-btn">Toggle theme</button>
    </header>
    <main class="layout">
      <aside class="panel left-panel">
        <div class="panel-heading"><div><small>CONFIGURATION</small><h2>Joint control</h2></div><span class="pill">6 AXES</span></div>
        <div id="jointControls" class="joint-list"></div>
        <div class="button-row">
          <button id="zeroBtn" class="secondary-btn">Zero all</button>
          <button id="homeBtn" class="primary-btn">Home pose</button>
        </div>
        <div class="section-divider"></div>
        <div class="panel-heading compact"><div><small>VISUALIZATION</small><h3>Display options</h3></div></div>
        <label class="check-row"><input id="framesToggle" type="checkbox" checked> Show DH coordinate frames</label>
        <label class="check-row"><input id="workspaceToggle" type="checkbox"> Show sampled workspace</label>
      </aside>

      <section class="viewport-column">
        <div class="viewport-toolbar">
          <div><span class="live-dot"></span> 3D LIVE VIEW <span class="muted">/ WORLD FRAME</span></div>
          <div class="toolbar-actions"><button id="resetCameraBtn" class="icon-btn">Reset camera</button></div>
        </div>
        <div id="viewport" class="viewport"></div>
        <div class="viewport-footer">
          <span>Drag to orbit</span><span>Scroll to zoom</span><span>Right-drag to pan</span>
          <span class="units">UNITS: METRES · DEGREES</span>
        </div>
        <div class="readout-grid">
          <div class="readout"><small>END EFFECTOR X</small><strong id="readX">—</strong><em>m</em></div>
          <div class="readout"><small>END EFFECTOR Y</small><strong id="readY">—</strong><em>m</em></div>
          <div class="readout"><small>END EFFECTOR Z</small><strong id="readZ">—</strong><em>m</em></div>
          <div class="readout"><small>POSITION ERROR</small><strong id="readError">—</strong><em>m</em></div>
        </div>
      </section>

      <aside class="panel right-panel">
        <div class="panel-heading"><div><small>TASK SPACE</small><h2>Inverse kinematics</h2></div><span class="pill teal">IK</span></div>
        <div class="mode-switch">
          <button id="positionMode" class="mode-btn active">Position only</button>
          <button id="poseMode" class="mode-btn">Full pose</button>
        </div>
        <div class="input-grid">
          <label>X <div class="unit-input"><input id="targetX" type="number" step="0.01" value="0.35"><span>m</span></div></label>
          <label>Y <div class="unit-input"><input id="targetY" type="number" step="0.01" value="0.05"><span>m</span></div></label>
          <label>Z <div class="unit-input"><input id="targetZ" type="number" step="0.01" value="0.55"><span>m</span></div></label>
        </div>
        <div id="orientationFields" class="input-grid orientation-fields disabled-fields">
          <label>Roll <div class="unit-input"><input id="targetRoll" type="number" value="0"><span>°</span></div></label>
          <label>Pitch <div class="unit-input"><input id="targetPitch" type="number" value="0"><span>°</span></div></label>
          <label>Yaw <div class="unit-input"><input id="targetYaw" type="number" value="0"><span>°</span></div></label>
        </div>
        <button id="solveBtn" class="primary-btn full-btn">Calculate IK solution <span>↗</span></button>
        <div id="ikStatus" class="status-card neutral">Enter a target and calculate a solution.</div>
        <div class="section-divider"></div>
        <div class="panel-heading compact"><div><small>ROBOT MATHEMATICS</small><h3>DH parameters</h3></div><button id="dhToggle" class="text-btn">Show table</button></div>
        <div id="dhPanel" class="dh-panel hidden">
          <p class="helper-text">Standard DH convention · lengths in metres · angles in degrees.</p>
          <div class="table-scroll"><table><thead><tr><th>J</th><th>θ₀ °</th><th>d</th><th>a</th><th>α °</th></tr></thead><tbody id="dhTableBody"></tbody></table></div>
          <button id="applyDHBtn" class="secondary-btn full-btn">Apply DH changes</button>
        </div>
        <div class="section-divider"></div>
        <div class="panel-heading compact"><div><small>MOTION</small><h3>Trajectory</h3></div></div>
        <div class="trajectory-row">
          <label>Duration <div class="unit-input"><input id="durationInput" type="number" min="0.5" max="30" step="0.5" value="3"><span>s</span></div></label>
          <button id="addWaypointBtn" class="secondary-btn">Save pose</button>
        </div>
        <div id="waypointList" class="waypoint-list"><span class="helper-text">Save joint poses to create a path.</span></div>
        <div class="button-row">
          <button id="playTrajectoryBtn" class="primary-btn">▶ Play path</button>
          <button id="clearWaypointsBtn" class="secondary-btn">Clear</button>
        </div>
      </aside>
    </main>
    <footer class="app-footer">EDUCATIONAL ROBOTICS SIMULATOR <span>Generic 6R model · Not for direct hardware control</span></footer>
  `;

  const joints = root.querySelector<HTMLDivElement>('#jointControls')!;
  for (let i = 0; i < 6; i++) {
    joints.insertAdjacentHTML('beforeend', `
      <div class="joint-control">
        <div class="joint-title"><label for="joint${i}">J${i + 1} <span>${['Base','Shoulder','Elbow','Wrist 1','Wrist 2','Wrist 3'][i]}</span></label><output id="jointValue${i}">0.0°</output></div>
        <input id="joint${i}" type="range" min="-180" max="180" step="0.5" value="0">
        <div class="range-labels"><span>-180°</span><span>+180°</span></div>
      </div>
    `);
  }
}
