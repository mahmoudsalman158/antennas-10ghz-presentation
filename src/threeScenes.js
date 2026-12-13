/**
 * ============================================================================
 * SIMPLE EXPLANATORY REAL-TIME THREE.JS 3D ENGINE (VITE ES MODULE)
 * 5 Genuine PBR WebGL 3D Interactive Models (Active-Slide Throttled = 60 FPS):
 *  - Slide 1  (idx 0): 3D Architectural Dipole Radiation Pattern + Copper Ring
 *  - Slide 3  (idx 2): 3D Coaxial Probe Microstrip + Live h/d Helical Inductor
 *  - Slide 8  (idx 7): 3D Microstrip Fringing E-Fields (Air vs. Substrate)
 *  - Slide 12 (idx 11): 3D Live Inset-Carving Patch + Incident/Reflected Waves
 *  - Slide 16 (idx 15): 3D Metallic Brushed-Bronze Conical Horn + 3D Wavefronts
 * ============================================================================
 */
import * as THREE from 'three';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function createStudioRenderer(canvas, w, h, clearHex = 0x0d1829, alpha = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha });
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  if (!alpha) renderer.setClearColor(clearHex, 1);
  return renderer;
}

function addStudioLights(scene) {
  scene.add(new THREE.AmbientLight(0xdce7f9, 0.78));
  const key = new THREE.DirectionalLight(0xfff5e4, 1.85);
  key.position.set(8, 12, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x60a5fa, 1.15);
  rim.position.set(-10, 6, -8);
  scene.add(rim);
  const fill = new THREE.PointLight(0xf5b969, 0.85, 30);
  fill.position.set(0, -4, 6);
  scene.add(fill);
}

function attachDragOrbit(canvas, state) {
  let down = false, lx = 0, ly = 0;
  canvas.style.cursor = 'grab';
  canvas.addEventListener('mousedown', (e) => { down = true; lx = e.clientX; ly = e.clientY; canvas.style.cursor = 'grabbing'; });
  window.addEventListener('mouseup', () => { down = false; canvas.style.cursor = 'grab'; });
  window.addEventListener('mousemove', (e) => {
    if (!down) return;
    state.yaw += (e.clientX - lx) * 0.0085;
    state.pitch = clamp(state.pitch + (e.clientY - ly) * 0.007, -0.95, 1.15);
    lx = e.clientX; ly = e.clientY;
  });
}

export function createThreeScenes(getActiveSlideIndex) {
  const controllers = {};

  /* --------------------------------------------------------------------------
     1. SLIDE 1 (idx 0): 3D ARCHITECTURAL DIPOLE RADIATION SHELL (Mouse Parallax)
     -------------------------------------------------------------------------- */
  const cCover = document.getElementById('s1-three-bg');
  if (cCover) {
    const renderer = createStudioRenderer(cCover, 1920, 1080, 0x0d182c, true);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1920 / 1080, 0.1, 100);
    camera.position.set(0, 0.8, 11.5);

    const group = new THREE.Group();
    group.position.set(3.55, 0.15, 0);
    scene.add(group);

    // Parametric Dipole Torus Wireframe Geometry (r = sin(theta))
    const uSeg = 26, vSeg = 32;
    const pts = [];
    for (let i = 1; i < uSeg; i++) {
      const u = (i / uSeg) * Math.PI;
      const r = 2.65 * Math.pow(Math.sin(u), 1.3);
      const ring = [];
      for (let j = 0; j <= vSeg; j++) {
        const v = (j / vSeg) * Math.PI * 2;
        ring.push(new THREE.Vector3(r * Math.sin(u) * Math.cos(v), r * Math.cos(u) * 1.18, r * Math.sin(u) * Math.sin(v)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ring),
        new THREE.LineBasicMaterial({ color: i === 13 ? 0x60a5fa : 0x2563eb, transparent: true, opacity: i === 13 ? 0.85 : 0.34 })
      );
      group.add(line);
      pts.push(ring);
    }
    for (let j = 0; j < vSeg; j += 2) {
      const meridian = pts.map((r) => r[j]);
      group.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(meridian),
        new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.22 })
      ));
    }

    // Warm Brushed Copper Equatorial Coordinate Ring + Vertical Dipole Axis
    const eqRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.028, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xe2984b, transparent: true, opacity: 0.65 })
    );
    eqRing.rotation.x = Math.PI * 0.5;
    group.add(eqRing);

    const dipoleRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 3.6, 16),
      new THREE.MeshBasicMaterial({ color: 0xf0c475 })
    );
    group.add(dipoleRod);

    // 3 Soft Expanding EM Wavefront Shells
    const pulseRings = [];
    for (let i = 0; i < 3; i++) {
      const rm = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.02, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.35 })
      );
      rm.rotation.x = Math.PI * 0.5;
      group.add(rm);
      pulseRings.push(rm);
    }

    let mx = 0, my = 0, smx = 0, smy = 0, t = 0;
    window.addEventListener('mousemove', (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 0) return;
      t += 0.008;
      smx += (mx - smx) * 0.05;
      smy += (my - smy) * 0.05;
      group.rotation.y = t + smx * 0.45;
      group.rotation.x = 0.26 + smy * 0.28;
      pulseRings.forEach((rm, i) => {
        const p = (t * 0.45 + i / 3) % 1;
        rm.scale.setScalar(0.8 + p * 3.3);
        rm.material.opacity = (1 - p) * 0.38;
      });
      renderer.render(scene, camera);
    };
    tick();
  }

  /* --------------------------------------------------------------------------
     2. SLIDE 3 (idx 2): 3D COAXIAL PROBE MICROSTRIP + LIVE h/d INDUCTOR COIL
     -------------------------------------------------------------------------- */
  const cProbe = document.getElementById('lab-1438-3d');
  if (cProbe) {
    const renderer = createStudioRenderer(cProbe, 1040, 520, 0x0d1829);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1040 / 520, 0.1, 100);
    camera.position.set(0, 3.2, 8.6);
    camera.lookAt(0, -0.1, 0);
    addStudioLights(scene);

    const root = new THREE.Group();
    scene.add(root);

    // Steel Ground Plane
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.24, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.34 })
    );
    ground.position.y = -1.25;
    root.add(ground);

    // Translucent Sapphire Dielectric Substrate (scales dynamically with h!)
    const substrate = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.5, 4.4),
      new THREE.MeshPhysicalMaterial({ color: 0x2563eb, transparent: true, opacity: 0.30, roughness: 0.16, metalness: 0.05 })
    );
    root.add(substrate);

    // Subtle Wireframe Edge on Substrate
    const subEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(6.4, 1.5, 4.4)),
      new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.5 })
    );
    root.add(subEdge);

    // Brushed Copper Microstrip Patch on top
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.16, 2.9),
      new THREE.MeshStandardMaterial({ color: 0xd47d34, metalness: 0.84, roughness: 0.22 })
    );
    root.add(patch);

    // Coaxial Brass Pin (scales radius with d!)
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.6, 24),
      new THREE.MeshStandardMaterial({ color: 0xf0b857, metalness: 0.88, roughness: 0.18 })
    );
    root.add(pin);

    // 3D Helical Series Inductor Coil Tube
    class Helix extends THREE.Curve {
      getPoint(u) {
        const a = u * Math.PI * 8;
        return new THREE.Vector3(Math.cos(a) * 0.38, -0.72 + u * 1.44, Math.sin(a) * 0.38);
      }
    }
    const coil = new THREE.Mesh(
      new THREE.TubeGeometry(new Helix(), 90, 0.068, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 })
    );
    root.add(coil);

    // 3 Orbiting 3D Magnetic Flux Rings
    const fluxRings = [];
    for (let i = 0; i < 3; i++) {
      const fr = new THREE.Mesh(
        new THREE.TorusGeometry(0.85 + i * 0.52, 0.032, 14, 56),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 - i * 0.18 })
      );
      fr.rotation.x = Math.PI * 0.5;
      root.add(fr);
      fluxRings.push(fr);
    }

    const orbit = { yaw: -0.42, pitch: 0.14 };
    attachDragOrbit(cProbe, orbit);
    let params = { h: 0.1575, d: 0.10 };
    let t = 0;

    controllers.updateProbe3D = (h, d) => { params.h = h; params.d = d; };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 2) return;
      t += 0.025;
      const hScale = clamp(params.h / 0.1575, 0.52, 1.95);
      const dScale = clamp(params.d / 0.10, 0.45, 2.1);

      const subH = 1.35 * hScale;
      const gndY = -1.35;
      const subMidY = gndY + 0.12 + subH * 0.5;
      const patchY = gndY + 0.12 + subH + 0.08;

      ground.position.y = gndY;
      substrate.scale.set(1, hScale * 0.9, 1);
      substrate.position.y = subMidY;
      subEdge.scale.copy(substrate.scale);
      subEdge.position.copy(substrate.position);
      patch.position.y = patchY;

      pin.scale.set(dScale, 0.72 + hScale * 0.32, dScale);
      pin.position.y = gndY + subH * 0.34;

      coil.scale.set(0.8 + dScale * 0.16, hScale * 0.86, 0.8 + dScale * 0.16);
      coil.position.y = subMidY;

      const fluxBoost = clamp((params.h / params.d) * 0.55, 0.65, 1.35);
      fluxRings.forEach((fr, i) => {
        fr.position.y = subMidY;
        fr.scale.setScalar((0.85 + 0.18 * fluxBoost) + Math.sin(t * 2.2 + i) * 0.04);
        fr.rotation.z = t * (1.1 - i * 0.22);
      });

      root.rotation.y = orbit.yaw + Math.sin(t * 0.35) * 0.18;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* --------------------------------------------------------------------------
     3. SLIDE 8 (idx 7): 3D FRINGING ELECTRIC FIELDS (Air ε=1 vs Substrate εᵣ=2.2)
     -------------------------------------------------------------------------- */
  const cFringe = document.getElementById('lab-s8-3d');
  if (cFringe) {
    const renderer = createStudioRenderer(cFringe, 1080, 420, 0x0d1829);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1080 / 420, 0.1, 100);
    camera.position.set(0, 2.3, 8.2);
    camera.lookAt(0, 0.1, 0);
    addStudioLights(scene);

    const root = new THREE.Group();
    scene.add(root);

    // Ground Plane + Translucent Substrate + Copper Feed Strip
    const gnd = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 4.6), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.34 }));
    gnd.position.y = -1.25; root.add(gnd);

    const sub = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.35, 4.6), new THREE.MeshPhysicalMaterial({ color: 0x2563eb, transparent: true, opacity: 0.30, roughness: 0.18 }));
    sub.position.y = -0.46; root.add(sub);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 4.6), new THREE.MeshStandardMaterial({ color: 0xd47d34, metalness: 0.85, roughness: 0.22 }));
    strip.position.y = 0.30; root.add(strip);

    // Straight Cobalt Field Lines inside Substrate
    const subLines = [];
    for (let xi = -2; xi <= 2; xi++) {
      for (let zi = -1; zi <= 1; zi++) {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 1.32, 10),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
        );
        cyl.position.set(xi * 0.44, -0.46, zi * 1.15);
        root.add(cyl);
        subLines.push(cyl);
      }
    }

    // 3D Warm Amber Fringing Arcs Leaping Through Air (ε = 1.0)!
    const airArcs = [];
    const arcProfiles = [
      [[-1.0, 0.34], [-1.95, 1.48], [-2.55, 0.1], [-2.15, -1.14]],
      [[-0.75, 0.34], [-2.25, 2.05], [-3.25, 0.25], [-2.75, -1.14]],
      [[1.0, 0.34], [1.95, 1.48], [2.55, 0.1], [2.15, -1.14]],
      [[0.75, 0.34], [2.25, 2.05], [3.25, 0.25], [2.75, -1.14]],
    ];
    for (let zi of [-1.1, 0, 1.1]) {
      for (const prof of arcProfiles) {
        const curve = new THREE.CubicBezierCurve3(
          new THREE.Vector3(prof[0][0], prof[0][1], zi),
          new THREE.Vector3(prof[1][0], prof[1][1], zi),
          new THREE.Vector3(prof[2][0], prof[2][1], zi),
          new THREE.Vector3(prof[3][0], prof[3][1], zi)
        );
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, 0.034, 8, false),
          new THREE.MeshBasicMaterial({ color: 0xf5b95b, transparent: true, opacity: 0.9 })
        );
        root.add(tube);
        airArcs.push(tube);
      }
    }

    const orbit = { yaw: -0.32, pitch: 0.08 };
    attachDragOrbit(cFringe, orbit);
    let focusMode = 'both', t = 0;

    controllers.setFringingFocus = (mode) => { focusMode = mode; };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 7) return;
      t += 0.018;
      airArcs.forEach((m) => { m.material.opacity = focusMode === 'sub' ? 0.18 : 0.92; });
      subLines.forEach((m) => { m.material.opacity = focusMode === 'air' ? 0.18 : 0.92; });
      root.rotation.y = orbit.yaw + Math.sin(t * 0.45) * 0.22;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* --------------------------------------------------------------------------
     4. SLIDE 12 (idx 11): LIVE 3D INSET-CARVING PATCH + INCIDENT/REFLECTED WAVE
     -------------------------------------------------------------------------- */
  const cInset = document.getElementById('lab-s12-3d');
  if (cInset) {
    const renderer = createStudioRenderer(cInset, 1140, 460, 0x0d1829);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1140 / 460, 0.1, 100);
    camera.position.set(-0.2, 5.2, 7.6);
    camera.lookAt(0, -0.3, 0);
    addStudioLights(scene);

    const root = new THREE.Group();
    scene.add(root);

    // PCB Substrate Base
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.48, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x152c52, roughness: 0.55, metalness: 0.2 })
    );
    board.position.y = -0.34;
    root.add(board);

    const cuMat = new THREE.MeshStandardMaterial({ color: 0xd98232, metalness: 0.85, roughness: 0.22 });
    // Copper Patch split into fixed back + two flanking wings + retracting center plug!
    const patchBack = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 3.8), cuMat);
    patchBack.position.set(2.35, -0.04, 0); root.add(patchBack);

    const topWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.32), cuMat);
    topWing.position.set(-0.4, -0.04, -1.24); root.add(topWing);

    const botWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.32), cuMat);
    botWing.position.set(-0.4, -0.04, 1.24); root.add(botWing);

    // Retractable Center Copper Plug (scales X dynamically as inset y₀ carves deeper!)
    const centerPlug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.122, 1.18), cuMat);
    root.add(centerPlug);

    // Copper Feed Strip extending into carved slot
    const feedStrip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.13, 0.48), cuMat);
    root.add(feedStrip);

    // Live 3D Forward & Reflected EM Wave Ribbons (built from dynamic BufferGeometry)
    const waveN = 70;
    const fwdPos = new Float32Array(waveN * 3);
    const fwdGeo = new THREE.BufferGeometry();
    fwdGeo.setAttribute('position', new THREE.BufferAttribute(fwdPos, 3));
    const fwdMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 3 });
    const fwdLine = new THREE.Line(fwdGeo, fwdMat);
    root.add(fwdLine);

    const refPos = new Float32Array(waveN * 3);
    const refGeo = new THREE.BufferGeometry();
    refGeo.setAttribute('position', new THREE.BufferAttribute(refPos, 3));
    const refMat = new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.9 });
    const refLine = new THREE.Line(refGeo, refMat);
    root.add(refLine);

    const orbit = { yaw: -0.20, pitch: 0.08 };
    attachDragOrbit(cInset, orbit);
    let y0Val = 0.0, t = 0;

    controllers.updateInset3D = (y0) => { y0Val = y0; };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 11) return;
      t += 0.08;

      const L = 0.9068, R0 = 152.44, Zc = 68.27;
      const frac = clamp(y0Val / 0.4534, 0, 0.98); // 0 .. L/2
      const rin = R0 * Math.pow(Math.cos((Math.PI * y0Val) / L), 2);
      const gamma = Math.abs((rin - Zc) / (rin + Zc));
      const matched = gamma < 0.02;

      // Physically carve center copper plug & advance microstrip feed inward!
      const remain = Math.max(0.02, 1 - frac);
      centerPlug.scale.set(remain, 1, 1);
      centerPlug.position.set(0.8 - remain * 1.2, -0.04, 0);

      const feedTipX = -1.6 + frac * 2.35;
      feedStrip.position.set(feedTipX - 2.2, -0.035, 0);

      // Update live 3D incident & reflected waves floating above feed strip!
      const xStart = -4.6, xEnd = feedTipX;
      for (let i = 0; i < waveN; i++) {
        const u = i / (waveN - 1);
        const x = xStart + u * (xEnd - xStart);
        fwdPos[i * 3] = x;
        fwdPos[i * 3 + 1] = 0.48 + Math.sin(x * 3.1 - t * 2.4) * 0.24;
        fwdPos[i * 3 + 2] = 0;

        refPos[i * 3] = x;
        refPos[i * 3 + 1] = 0.48 + Math.sin(x * 3.1 + t * 2.7) * (gamma * 0.65);
        refPos[i * 3 + 2] = 0.14;
      }
      fwdGeo.attributes.position.needsUpdate = true;
      refGeo.attributes.position.needsUpdate = true;
      fwdMat.color.setHex(matched ? 0x4ade80 : 0x38bdf8);
      refMat.opacity = gamma > 0.018 ? clamp(gamma * 2.2, 0.25, 0.95) : 0;

      root.rotation.y = orbit.yaw;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* --------------------------------------------------------------------------
     5. SLIDE 16 (idx 15): 3D METALLIC BRUSHED-BRONZE CONICAL HORN + WAVEFRONTS
     -------------------------------------------------------------------------- */
  const cHorn = document.getElementById('lab-s16-3d');
  if (cHorn) {
    const renderer = createStudioRenderer(cHorn, 980, 560, 0x0d1829);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 980 / 560, 0.1, 100);
    camera.position.set(0, 1.4, 9.6);
    camera.lookAt(0.2, 0, 0);
    addStudioLights(scene);

    const hornGroup = new THREE.Group();
    hornGroup.position.set(-0.5, 0, 0);
    scene.add(hornGroup);

    // Cylindrical Steel Waveguide Throat
    const throat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 1.9, 32),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.28 })
    );
    throat.rotation.z = Math.PI * 0.5;
    throat.position.x = -2.95;
    hornGroup.add(throat);

    // Brushed Bronze Conical Horn Shell (matches exact 39.81° total flare geometry!)
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.02, 0.54, 4.2, 48, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xc97b32, metalness: 0.84, roughness: 0.24, side: THREE.DoubleSide })
    );
    cone.rotation.z = -Math.PI * 0.5;
    cone.position.x = 0.08;
    hornGroup.add(cone);

    // Polished Brass Aperture Rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(2.02, 0.065, 16, 56),
      new THREE.MeshStandardMaterial({ color: 0xf6cf7c, metalness: 0.9, roughness: 0.2 })
    );
    rim.rotation.y = Math.PI * 0.5;
    rim.position.x = 2.18;
    hornGroup.add(rim);

    // 5 Animated 3D Emerald Collimated Wavefront Rings
    const waves = [];
    for (let i = 0; i < 5; i++) {
      const w = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.042, 14, 56),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.75 })
      );
      w.rotation.y = Math.PI * 0.5;
      hornGroup.add(w);
      waves.push(w);
    }

    const orbit = { yaw: -0.46, pitch: 0.20 };
    attachDragOrbit(cHorn, orbit);
    let t = 0;

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 15) return;
      t += 0.015;
      waves.forEach((w, i) => {
        const p = (t * 0.5 + i / 5) % 1;
        w.position.x = 2.3 + p * 3.1;
        w.scale.setScalar(0.98 + p * 0.36);
        w.material.opacity = (1 - p) * 0.78;
      });
      hornGroup.rotation.y = orbit.yaw + Math.sin(t * 0.4) * 0.16;
      hornGroup.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  return controllers;
}
