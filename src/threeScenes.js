/**
 * ============================================================================
 * PHOTOREALISTIC PBR THREE.JS RF HARDWARE ENGINE (10 GHz X-BAND LAB MODELS)
 * Uses Three.js RoomEnvironment HDR studio reflections + procedural micro-grain
 * copper, PTFE RT/duroid 5880 ceramic, machined brass, silver solder & anodized
 * aluminum hardware geometry matching real commercial microwave components:
 *  - Slide 1  (idx 0): 3D Analytical Far-Field Radiation Surface + Patch Reference
 *  - Slide 3  (idx 2): Real Rogers RT/duroid 5880 Cutaway + 4-Bolt Gold SMA Jack
 *  - Slide 8  (idx 7): Real RT/duroid 5880 Microstrip Strip + 3D Fringing Fields
 *  - Slide 12 (idx 11): Real RT/duroid 5880 Inset Patch + Edge-Launch Gold SMA
 *  - Slide 16 (idx 15): Real X-Band 20 dB Conical Horn + UG-39/U WR-90 Flange
 *                       + True Balanis Bessel J1(u)/u 3D Far-Field Gain Lobe
 * ============================================================================
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ----------------------------------------------------------------------------
   PROCEDURAL MICRO-SURFACE TEXTURES (Brushed Copper, PTFE Ceramic, CNC Lathe)
   ---------------------------------------------------------------------------- */
function makeBrushedMetalTexture(baseHex, streakAlpha = 0.14, horizontal = true) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const shade = (i * 53) % 2 === 0 ? 255 : 0;
    const a = (((i * 19) % 100) / 100) * streakAlpha;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${a})`;
    if (horizontal) ctx.fillRect(0, (i * 37) % 512, 512, 1 + (i % 2));
    else ctx.fillRect((i * 37) % 512, 0, 1 + (i % 2), 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePtfeTexture() {
  // Authentic Rogers RT/duroid 5880 matte pale ceramic-grey PTFE glass-microfiber texture
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D5D9DF';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const dark = i % 2 === 0;
    ctx.fillStyle = dark ? 'rgba(90,102,118,0.08)' : 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBumpNoiseTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const g = 110 + ((i * 29) % 38);
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(0, (i * 17) % 256, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createLabRenderer(canvas, w, h, clearHex = 0x101827, alpha = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha });
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!alpha) renderer.setClearColor(clearHex, 1);
  return renderer;
}

function setupStudioEnvironment(renderer, scene, addFloor = true) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff8ee, 1.45);
  key.position.set(7, 12, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0005;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xcbe0ff, 0.72);
  fill.position.set(-9, 6, -7);
  scene.add(fill);

  if (addFloor) {
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshStandardMaterial({ color: 0x131d2f, roughness: 0.78, metalness: 0.12 })
    );
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.y = -2.55;
    floor.receiveShadow = true;
    scene.add(floor);
  }
}

function createSharedMaterials() {
  const bump = makeBumpNoiseTexture();
  return {
    copper: new THREE.MeshStandardMaterial({
      map: makeBrushedMetalTexture('#CE7B3B', 0.12, true),
      bumpMap: bump,
      bumpScale: 0.008,
      metalness: 0.88,
      roughness: 0.24,
    }),
    gold: new THREE.MeshStandardMaterial({
      map: makeBrushedMetalTexture('#E1B44C', 0.10, true),
      bumpMap: bump,
      bumpScale: 0.005,
      metalness: 0.94,
      roughness: 0.18,
    }),
    solder: new THREE.MeshStandardMaterial({
      color: 0xd8dde4,
      metalness: 0.92,
      roughness: 0.22,
    }),
    steel: new THREE.MeshStandardMaterial({
      map: makeBrushedMetalTexture('#B4BCC8', 0.10, true),
      metalness: 0.88,
      roughness: 0.30,
    }),
    ptfeSolid: new THREE.MeshStandardMaterial({
      map: makePtfeTexture(),
      roughness: 0.78,
      metalness: 0.02,
    }),
    ptfeCutaway: new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.34,
      roughness: 0.22,
      metalness: 0.02,
    }),
    ptfeWhiteRing: new THREE.MeshStandardMaterial({
      color: 0xf4f5f7,
      roughness: 0.45,
      metalness: 0.0,
    }),
    anodizedSlate: new THREE.MeshStandardMaterial({
      map: makeBrushedMetalTexture('#283C5A', 0.09, false),
      bumpMap: bump,
      bumpScale: 0.01,
      metalness: 0.62,
      roughness: 0.36,
    }),
    silverCavity: new THREE.MeshStandardMaterial({
      map: makeBrushedMetalTexture('#DCE2EA', 0.08, false),
      metalness: 0.94,
      roughness: 0.16,
      side: THREE.DoubleSide,
    }),
  };
}

function attachDragOrbit(canvas, state, onDragStart = null) {
  let down = false, lx = 0, ly = 0;
  const initYaw = state.yaw, initPitch = state.pitch, initZoom = state.zoom ?? 1.0;
  state.targetYaw = state.yaw;
  state.targetPitch = state.pitch;
  state.zoom = initZoom;
  state.targetZoom = initZoom;

  canvas.style.cursor = 'grab';
  const startDrag = (cx, cy) => {
    down = true; lx = cx; ly = cy;
    canvas.style.cursor = 'grabbing';
    if (onDragStart) onDragStart();
  };
  const moveDrag = (cx, cy) => {
    if (!down) return;
    state.targetYaw += (cx - lx) * 0.0085;
    state.targetPitch = clamp(state.targetPitch + (cy - ly) * 0.007, -1.15, 1.35);
    lx = cx; ly = cy;
  };
  const endDrag = () => {
    down = false;
    canvas.style.cursor = 'grab';
  };

  canvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
  window.addEventListener('mouseup', endDrag);
  window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener('touchend', endDrag, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (down && e.touches.length === 1) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.targetZoom = clamp(state.targetZoom + e.deltaY * 0.0008, 0.72, 1.48);
  }, { passive: false });

  canvas.addEventListener('dblclick', () => {
    state.targetYaw = initYaw;
    state.targetPitch = initPitch;
    state.targetZoom = initZoom;
  });
}

function stepOrbitDamping(state) {
  state.yaw += (state.targetYaw - state.yaw) * 0.14;
  state.pitch += (state.targetPitch - state.pitch) * 0.14;
  state.zoom += (state.targetZoom - state.zoom) * 0.14;
}

/**
 * Builds a realistic gold-plated Brass 4-Bolt Flange SMA Jack (bottom mount for 14.38)
 */
function buildBottomFlangeSMA(mats) {
  const sma = new THREE.Group();
  // Square machined brass flange
  const flange = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.18), mats.gold);
  flange.position.y = -0.07;
  sma.add(flange);

  // 4 stainless corner socket bolts
  for (const sx of [-0.42, 0.42]) {
    for (const sz of [-0.42, 0.42]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 6), mats.steel);
      bolt.position.set(sx, -0.08, sz);
      sma.add(bolt);
    }
  }

  // Threaded SMA barrel pointing downward
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.82, 28), mats.gold);
  barrel.position.y = -0.55;
  sma.add(barrel);

  // Fine SMA thread rings
  for (let i = 0; i < 7; i++) {
    const thr = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.018, 8, 28), mats.gold);
    thr.rotation.x = Math.PI * 0.5;
    thr.position.y = -0.24 - i * 0.095;
    sma.add(thr);
  }

  // White PTFE Teflon dielectric insulator inside SMA barrel + inner gold contact socket
  const teflon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.84, 20), mats.ptfeWhiteRing);
  teflon.position.y = -0.55;
  sma.add(teflon);

  const innerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 16), mats.gold);
  innerPin.position.y = -0.55;
  sma.add(innerPin);

  // Ground-plane anti-pad white PTFE dielectric collar isolating coax pin from bottom copper ground
  const antiPad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 24), mats.ptfeWhiteRing);
  antiPad.position.y = 0.07;
  sma.add(antiPad);

  return sma;
}

/**
 * Builds a realistic Edge-Launch Gold SMA Connector clamped to left PCB edge (for 14.14)
 */
function buildEdgeLaunchSMA(mats) {
  const sma = new THREE.Group();
  // Main machined square body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.84), mats.gold);
  body.position.set(-0.34, -0.08, 0);
  sma.add(body);

  // Upper & lower gold board-clamp mounting legs hugging PCB edge cleanly
  for (const lz of [-0.30, 0.30]) {
    const topLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.16), mats.gold);
    topLeg.position.set(0.24, 0.185, lz); sma.add(topLeg);
    const botLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.16), mats.gold);
    botLeg.position.set(0.24, -0.37, lz); sma.add(botLeg);
  }

  // Hex nut flange + threaded SMA coaxial barrel pointing left
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 6), mats.gold);
  hex.rotation.z = Math.PI * 0.5; hex.position.set(-0.80, -0.06, 0); sma.add(hex);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.88, 28), mats.gold);
  barrel.rotation.z = Math.PI * 0.5; barrel.position.set(-1.32, -0.06, 0); sma.add(barrel);

  for (let i = 0; i < 6; i++) {
    const thr = new THREE.Mesh(new THREE.TorusGeometry(0.266, 0.018, 8, 28), mats.gold);
    thr.rotation.y = Math.PI * 0.5;
    thr.position.set(-1.02 - i * 0.11, -0.06, 0);
    sma.add(thr);
  }

  // White PTFE core + outer female socket + gold launch pin soldered onto feed trace
  const teflon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.90, 20), mats.ptfeWhiteRing);
  teflon.rotation.z = Math.PI * 0.5; teflon.position.set(-1.32, -0.06, 0); sma.add(teflon);

  const outerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 16), mats.gold);
  outerPin.rotation.z = Math.PI * 0.5; outerPin.position.set(-1.32, -0.06, 0); sma.add(outerPin);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 16), mats.gold);
  pin.rotation.z = Math.PI * 0.5; pin.position.set(0.26, 0.185, 0); sma.add(pin);

  // Gleaming silver solder bead bonding pin to copper microstrip trace
  const solder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), mats.solder);
  solder.scale.set(1.65, 0.62, 1.18);
  solder.position.set(0.32, 0.185, 0);
  sma.add(solder);

  return sma;
}

/**
 * Exact Bessel J1(x) approximation (Abramowitz & Stegun) for true Balanis Conical Horn 3D Pattern!
 */
function besselJ1(x) {
  const ax = Math.abs(x);
  if (ax < 1e-6) return 0;
  if (ax < 8.0) {
    const y = x * x;
    const ans1 = x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * (-30.16036606))))));
    const ans2 = 144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y * 1.0))));
    return ans1 / ans2;
  }
  const z = 8.0 / ax, y = z * z, xx = ax - 2.356194491;
  const ans1 = 1.0 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * (-0.240337019e-6))));
  const ans2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  const res = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * ans1 - z * Math.sin(xx) * ans2);
  return x < 0 ? -res : res;
}

/**
 * Builds true physics-based 3D Balanis Conical Horn Far-Field Radiation Lobe (ka = 13.841 / 2 = 6.92)
 */
function buildConicalHornPatternMesh() {
  const ka = 6.92; // exact π*d_m / λ = 13.841 -> k*a = 6.9205!
  const tSeg = 64, pSeg = 36;
  const positions = [], colors = [], indices = [];

  for (let i = 0; i <= tSeg; i++) {
    const theta = (i / tSeg) * (Math.PI * 0.48); // forward hemisphere 0..86 deg
    const u = ka * Math.sin(theta);
    const airy = u < 1e-4 ? 1.0 : Math.abs((2 * besselJ1(u)) / u);
    const cosF = 0.5 * (1 + Math.cos(theta));
    const mag = Math.pow(airy * cosF, 0.72); // crisp visible 20 dB main lobe + sidelobe ring!
    const r = 0.18 + mag * 3.85;

    // Authentic CST / HFSS RF gain heatmap: deep cobalt -> teal -> emerald -> gold -> crimson peak
    const c = new THREE.Color();
    if (mag > 0.78) c.setRGB(0.88, 0.20 + (1.0 - mag) * 1.4, 0.12);
    else if (mag > 0.52) c.setRGB(0.95, 0.62 + (0.78 - mag) * 0.7, 0.14);
    else if (mag > 0.26) c.setRGB(0.10, 0.72, 0.44);
    else c.setRGB(0.14, 0.44, 0.92);

    for (let j = 0; j <= pSeg; j++) {
      const phi = (j / pSeg) * Math.PI * 2;
      const x = r * Math.cos(theta); // horn radiates along +X axis!
      const y = r * Math.sin(theta) * Math.cos(phi);
      const z = r * Math.sin(theta) * Math.sin(phi);
      positions.push(x, y, z);
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < tSeg; i++) {
    for (let j = 0; j < pSeg; j++) {
      const a = i * (pSeg + 1) + j;
      const b = a + pSeg + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const group = new THREE.Group();
  const solidMesh = new THREE.Mesh(
    geo,
    new THREE.MeshPhongMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.74,
      shininess: 35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(solidMesh);

  // Fine CST-style far-field latitude/longitude wireframe contour
  const wireMesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    })
  );
  group.add(wireMesh);

  // Boresight axis reference ray (theta = 0 deg, 20 dB peak)
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4.35, 0, 0),
  ]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineBasicMaterial({ color: 0xf5b95b, transparent: true, opacity: 0.72 })
  );
  group.add(axisLine);

  return group;
}

export function createThreeScenes(getActiveSlideIndex) {
  const controllers = {};
  const mats = createSharedMaterials();

  /* ==========================================================================
     SLIDE 1 (idx 0): REALISTIC 3D X-BAND PATCH + COMPUTED FAR-FIELD PATTERN
     ========================================================================== */
  const cCover = document.getElementById('s1-three-bg');
  if (cCover) {
    const renderer = createLabRenderer(cCover, 1920, 1080, 0x0d182c, true);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1920 / 1080, 0.1, 100);
    camera.position.set(0, 1.4, 11.4);
    setupStudioEnvironment(renderer, scene, false);

    const group = new THREE.Group();
    group.position.set(3.55, -0.1, 0);
    scene.add(group);

    // Real miniature RT/duroid 5880 patch PCB sitting at origin of the radiation pattern!
    const miniSub = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.7), mats.ptfeSolid);
    group.add(miniSub);
    const miniPatch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.05), mats.copper);
    miniPatch.position.y = 0.135; group.add(miniPatch);
    const miniGnd = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.04, 1.72), mats.copper);
    miniGnd.position.y = -0.13; group.add(miniGnd);

    // Smooth 3D Broadside Patch Far-Field Radiation Lobe rising above the real PCB!
    const lobeGeo = new THREE.SphereGeometry(2.25, 42, 28, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const pos = lobeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      const theta = Math.atan2(r, Math.max(0.001, y));
      const gain = Math.pow(Math.cos(theta), 1.65);
      pos.setXYZ(i, pos.getX(i) * gain * 0.92, y * gain * 1.45 + 0.16, pos.getZ(i) * gain * 0.92);
    }
    lobeGeo.computeVertexNormals();
    const lobeMesh = new THREE.Mesh(
      lobeGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.24, roughness: 0.2, wireframe: false, side: THREE.DoubleSide })
    );
    group.add(lobeMesh);
    const lobeWire = new THREE.Mesh(
      lobeGeo,
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, wireframe: true, transparent: true, opacity: 0.28 })
    );
    group.add(lobeWire);

    // Brushed gold equatorial azimuth ring
    const azRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.95, 0.022, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xe2984b, transparent: true, opacity: 0.6 })
    );
    azRing.rotation.x = Math.PI * 0.5;
    group.add(azRing);

    let mx = 0, my = 0, smx = 0, smy = 0, t = 0;
    window.addEventListener('mousemove', (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 0) return;
      t += 0.0065;
      smx += (mx - smx) * 0.05;
      smy += (my - smy) * 0.05;
      group.rotation.y = t + smx * 0.45;
      group.rotation.x = 0.28 + smy * 0.24;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* ==========================================================================
     SLIDE 3 (idx 2): REAL ROGERS RT/DUROID 5880 PROBE PATCH + 4-BOLT GOLD SMA
     ========================================================================== */
  const cProbe = document.getElementById('lab-1438-3d');
  if (cProbe) {
    const renderer = createLabRenderer(cProbe, 1040, 520, 0x101827);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1040 / 520, 0.1, 100);
    camera.position.set(0, 1.05, 9.6);
    camera.lookAt(0, -0.45, 0);
    setupStudioEnvironment(renderer, scene, true);

    const root = new THREE.Group();
    scene.add(root);

    // Solid bottom copper ground plane
    const ground = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.12, 4.4), mats.copper);
    ground.castShadow = true;
    root.add(ground);

    // Real 4-bolt Gold SMA Bulkhead Jack mounted cleanly underneath ground plane!
    const smaJack = buildBottomFlangeSMA(mats);
    root.add(smaJack);

    // Real Rogers RT/duroid 5880 Substrate (cutaway back half solid ceramic PTFE + optional translucent front!)
    const subBack = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.35, 2.2), mats.ptfeSolid);
    subBack.position.z = -1.1;
    subBack.castShadow = true;
    root.add(subBack);

    const subFront = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.35, 2.2), mats.ptfeCutaway);
    subFront.position.z = 1.1;
    root.add(subFront);

    // Brushed electroplated Copper Microstrip Patch
    const patch = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.10, 2.8), mats.copper);
    patch.castShadow = true;
    root.add(patch);

    // Silver-tin solder fillet where coax inner pin meets patch top
    const solderFillet = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 24), mats.solder);
    root.add(solderFillet);

    // Real Gold Coaxial Center Conductor Pin rising through PTFE board
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.0, 24), mats.gold);
    root.add(pin);

    // Optional Equivalent Series Inductor Helix Overlay
    class Helix extends THREE.Curve {
      getPoint(u) {
        const a = u * Math.PI * 8;
        return new THREE.Vector3(Math.cos(a) * 0.34, -0.62 + u * 1.24, Math.sin(a) * 0.34);
      }
    }
    const coilOverlay = new THREE.Mesh(
      new THREE.TubeGeometry(new Helix(), 88, 0.048, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.4, metalness: 0.85, roughness: 0.2 })
    );
    coilOverlay.visible = false;
    root.add(coilOverlay);

    // Concentric Magnetic H-Field Streamlines circling the coaxial pin (Ampere's Law)
    const hRings = [];
    for (let i = 0; i < 3; i++) {
      const hr = new THREE.Mesh(
        new THREE.TorusGeometry(0.68 + i * 0.44, 0.024, 12, 56),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 - i * 0.18 })
      );
      hr.rotation.x = Math.PI * 0.5;
      root.add(hr);
      hRings.push(hr);
    }

    const orbit = { yaw: -0.46, pitch: 0.03 };
    attachDragOrbit(cProbe, orbit);
    let params = { h: 0.1575, d: 0.10, showCoil: false, solidFront: false };
    let t = 0;

    controllers.updateProbe3D = (h, d) => { params.h = h; params.d = d; };
    controllers.setProbeMode = (mode) => {
      if (mode === 'coil') { params.showCoil = true; params.solidFront = false; }
      else if (mode === 'solid') { params.showCoil = false; params.solidFront = true; }
      else { params.showCoil = false; params.solidFront = false; }
    };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 2) return;
      t += 0.022;
      const hScale = clamp(params.h / 0.1575, 0.55, 1.9);
      const dScale = clamp(params.d / 0.10, 0.45, 2.1);

      const subH = 1.25 * hScale;
      const gndY = -0.68;
      const subMidY = gndY + 0.06 + subH * 0.5;
      const patchY = gndY + 0.06 + subH + 0.05;

      ground.position.y = gndY;
      smaJack.position.y = gndY - 0.06;

      subBack.scale.set(1, subH / 1.35, 1);
      subBack.position.y = subMidY;

      subFront.scale.set(1, subH / 1.35, 1);
      subFront.position.y = subMidY;
      subFront.material = params.solidFront ? mats.ptfeSolid : mats.ptfeCutaway;

      patch.position.y = patchY;
      solderFillet.position.y = patchY + 0.09;
      solderFillet.scale.set(0.8 + dScale * 0.25, 1, 0.8 + dScale * 0.25);

      const pinTotalH = subH + 0.82;
      pin.scale.set(dScale, pinTotalH / 2.0, dScale);
      pin.position.y = patchY - pinTotalH * 0.5 + 0.04;

      coilOverlay.visible = params.showCoil;
      coilOverlay.scale.set(0.85 + dScale * 0.15, (subH * 0.9) / 1.24, 0.85 + dScale * 0.15);
      coilOverlay.position.y = subMidY;

      const fluxBoost = clamp((params.h / params.d) * 0.55, 0.65, 1.35);
      hRings.forEach((hr, i) => {
        hr.visible = !params.solidFront;
        hr.position.y = subMidY;
        hr.scale.setScalar((0.88 + 0.14 * fluxBoost) + Math.sin(t * 2.4 + i) * 0.04);
        hr.rotation.z = t * (1.1 - i * 0.22);
      });

      stepOrbitDamping(orbit);
      camera.position.set(0, 1.05 * orbit.zoom, 9.6 * orbit.zoom);
      camera.lookAt(0, -0.45, 0);
      root.rotation.y = orbit.yaw + Math.sin(t * 0.28) * 0.10;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* ==========================================================================
     SLIDE 8 (idx 7): REAL RT/DUROID 5880 MICROSTRIP STRIP + 3D FRINGING FIELDS
     ========================================================================== */
  const cFringe = document.getElementById('lab-s8-3d');
  if (cFringe) {
    const renderer = createLabRenderer(cFringe, 1080, 420, 0x101827);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1080 / 420, 0.1, 100);
    camera.position.set(0, 2.2, 8.2);
    camera.lookAt(0, 0.05, 0);
    setupStudioEnvironment(renderer, scene, true);

    const root = new THREE.Group();
    scene.add(root);

    // Copper Ground Plane + Real Ceramic-Grey RT/duroid 5880 Substrate + Copper Feed Strip
    const gnd = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 4.4), mats.copper);
    gnd.position.y = -1.22; root.add(gnd);

    const sub = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.30, 4.4), mats.ptfeCutaway);
    sub.position.y = -0.50; root.add(sub);

    const subEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(7.6, 1.30, 4.4)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 })
    );
    subEdge.position.y = -0.50; root.add(subEdge);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 4.4), mats.copper);
    strip.position.y = 0.21; strip.castShadow = true; root.add(strip);

    // Straight Cobalt E-field columns inside RT/duroid 5880 (ε_r = 2.2)
    const subLines = [];
    for (let xi = -2; xi <= 2; xi++) {
      for (let zi = -1; zi <= 1; zi++) {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 1.28, 10),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
        );
        cyl.position.set(xi * 0.44, -0.50, zi * 1.15);
        root.add(cyl);
        subLines.push(cyl);
      }
    }

    // Curved Amber Air Fringing E-Field Tubes (ε = 1.0)
    const airArcs = [];
    const profiles = [
      [[-1.08, 0.24], [-1.95, 1.42], [-2.55, 0.1], [-2.15, -1.14]],
      [[-0.82, 0.24], [-2.25, 1.98], [-3.25, 0.25], [-2.75, -1.14]],
      [[1.08, 0.24], [1.95, 1.42], [2.55, 0.1], [2.15, -1.14]],
      [[0.82, 0.24], [2.25, 1.98], [3.25, 0.25], [2.75, -1.14]],
    ];
    for (const zi of [-1.1, 0, 1.1]) {
      for (const p of profiles) {
        const curve = new THREE.CubicBezierCurve3(
          new THREE.Vector3(p[0][0], p[0][1], zi),
          new THREE.Vector3(p[1][0], p[1][1], zi),
          new THREE.Vector3(p[2][0], p[2][1], zi),
          new THREE.Vector3(p[3][0], p[3][1], zi)
        );
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, 0.030, 8, false),
          new THREE.MeshBasicMaterial({ color: 0xf5b95b, transparent: true, opacity: 0.9 })
        );
        root.add(tube);
        airArcs.push(tube);
      }
    }

    const orbit = { yaw: -0.32, pitch: 0.10 };
    attachDragOrbit(cFringe, orbit);
    let focusMode = 'both', t = 0;
    controllers.setFringingFocus = (mode) => { focusMode = mode; };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 7) return;
      t += 0.016;
      airArcs.forEach((m) => { m.material.opacity = focusMode === 'sub' ? 0.16 : 0.92; });
      subLines.forEach((m) => { m.material.opacity = focusMode === 'air' ? 0.16 : 0.92; });
      stepOrbitDamping(orbit);
      camera.position.set(0, 2.2 * orbit.zoom, 8.2 * orbit.zoom);
      camera.lookAt(0, 0.05, 0);
      root.rotation.y = orbit.yaw + Math.sin(t * 0.35) * 0.14;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* ==========================================================================
     SLIDE 12 (idx 11): REAL RT/DUROID 5880 INSET PATCH + EDGE-LAUNCH GOLD SMA
     ========================================================================== */
  const cInset = document.getElementById('lab-s12-3d');
  if (cInset) {
    const renderer = createLabRenderer(cInset, 1140, 460, 0x101827);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1140 / 460, 0.1, 100);
    camera.position.set(-0.4, 4.9, 8.0);
    camera.lookAt(-0.1, -0.2, 0);
    setupStudioEnvironment(renderer, scene, true);

    const root = new THREE.Group();
    scene.add(root);

    // Solid Copper Bottom Ground Plane + Real Matte Off-White RT/duroid 5880 PTFE Board!
    const gnd = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.08, 5.2), mats.copper);
    gnd.position.set(0.3, -0.58, 0); root.add(gnd);

    const board = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.42, 5.2), mats.ptfeSolid);
    board.position.set(0.3, -0.33, 0); board.castShadow = true; board.receiveShadow = true;
    root.add(board);

    // Real Edge-Launch Gold SMA Connector Clamped to Left Edge of PCB!
    const edgeSma = buildEdgeLaunchSMA(mats);
    edgeSma.position.set(-4.1, -0.26, 0);
    root.add(edgeSma);

    // Brushed Copper Patch split cleanly for real-time inset slot carving!
    const patchBack = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 3.6), mats.copper);
    patchBack.position.set(2.35, -0.08, 0); root.add(patchBack);

    const topWing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.24), mats.copper);
    topWing.position.set(-0.25, -0.08, -1.18); root.add(topWing);

    const botWing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.24), mats.copper);
    botWing.position.set(-0.25, -0.08, 1.18); root.add(botWing);

    const centerPlug = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.082, 1.12), mats.copper);
    root.add(centerPlug);

    // Precision Microstrip Copper Feed Trace extending from SMA solder bead into inset!
    const feedStrip = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.085, 0.46), mats.copper);
    root.add(feedStrip);

    // Live 3D Forward & Reflected EM Wave Ribbons (crisp volumetric strips visible from back of lecture hall!)
    const waveN = 64;
    const makeWaveRibbon = (hexColor, opacity = 0.92) => {
      const positions = new Float32Array(waveN * 2 * 3);
      const indices = [];
      for (let i = 0; i < waveN - 1; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(indices);
      const mat = new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      return { mesh, geo, mat, positions };
    };
    const fwdWave = makeWaveRibbon(0x38bdf8, 0.95);
    root.add(fwdWave.mesh);
    const refWave = makeWaveRibbon(0xef4444, 0.92);
    root.add(refWave.mesh);

    const orbit = { yaw: -0.22, pitch: 0.12 };
    attachDragOrbit(cInset, orbit);
    let y0Val = 0.0, t = 0;
    controllers.updateInset3D = (y0) => { y0Val = y0; };
    controllers.setInsetCameraView = (view) => {
      if (view === 'top') {
        orbit.targetYaw = 0.0;
        orbit.targetPitch = 0.96;
        orbit.targetZoom = 0.94;
      } else {
        orbit.targetYaw = -0.22;
        orbit.targetPitch = 0.12;
        orbit.targetZoom = 1.0;
      }
    };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 11) return;
      t += 0.075;

      const L = 0.9068, R0 = 152.44, Zc = 68.27;
      const frac = clamp(y0Val / 0.4534, 0, 0.98);
      const rin = R0 * Math.pow(Math.cos((Math.PI * y0Val) / L), 2);
      const gamma = Math.abs((rin - Zc) / (rin + Zc));
      const matched = gamma < 0.02;

      const remain = Math.max(0.02, 1 - frac);
      centerPlug.scale.set(remain, 1, 1);
      centerPlug.position.set(0.90 - remain * 1.15, -0.08, 0);

      const feedTipX = -1.4 + frac * 2.25;
      const feedLen = feedTipX - (-4.05);
      feedStrip.scale.set(feedLen / 4.4, 1, 1);
      feedStrip.position.set(-4.05 + feedLen * 0.5, -0.075, 0);

      const halfW = 0.048;
      for (let i = 0; i < waveN; i++) {
        const u = i / (waveN - 1);
        const x = -3.8 + u * (feedTipX - (-3.8));
        const yf = 0.44 + Math.sin(x * 3.1 - t * 2.3) * 0.24;
        const idx6 = i * 6;
        fwdWave.positions[idx6] = x; fwdWave.positions[idx6 + 1] = yf - halfW; fwdWave.positions[idx6 + 2] = 0;
        fwdWave.positions[idx6 + 3] = x; fwdWave.positions[idx6 + 4] = yf + halfW; fwdWave.positions[idx6 + 5] = 0;

        const yr = 0.44 + Math.sin(x * 3.1 + t * 2.6) * (gamma * 0.64);
        refWave.positions[idx6] = x; refWave.positions[idx6 + 1] = yr - halfW; refWave.positions[idx6 + 2] = 0.18;
        refWave.positions[idx6 + 3] = x; refWave.positions[idx6 + 4] = yr + halfW; refWave.positions[idx6 + 5] = 0.18;
      }
      fwdWave.geo.attributes.position.needsUpdate = true;
      refWave.geo.attributes.position.needsUpdate = true;
      fwdWave.mat.color.setHex(matched ? 0x4ade80 : 0x38bdf8);
      refWave.mesh.visible = gamma > 0.015;
      refWave.mat.opacity = gamma > 0.015 ? clamp(gamma * 2.2, 0.3, 0.95) : 0;

      stepOrbitDamping(orbit);
      camera.position.set(-0.4 * orbit.zoom, 4.9 * orbit.zoom, 8.0 * orbit.zoom);
      camera.lookAt(-0.1, -0.2, 0);
      root.rotation.y = orbit.yaw;
      root.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  /* ==========================================================================
     SLIDE 16 (idx 15): REAL X-BAND 20 dB CONICAL HORN + UG-39/U WR-90 FLANGE
                        + EXACT BALANIS BESSEL J1 3D FAR-FIELD GAIN PATTERN!
     ========================================================================== */
  const cHorn = document.getElementById('lab-s16-3d');
  if (cHorn) {
    const renderer = createLabRenderer(cHorn, 980, 560, 0x101827);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 980 / 560, 0.1, 100);
    camera.position.set(0.3, 1.4, 10.6);
    camera.lookAt(0.3, 0, 0);
    setupStudioEnvironment(renderer, scene, true);

    const hornGroup = new THREE.Group();
    hornGroup.position.set(-0.9, 0.05, 0);
    scene.add(hornGroup);

    // 1. Machined Square UG-39/U Waveguide Flange with 4 Corner Hex Bolts & WR-90 Cavity Opening
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.95, 1.95), mats.steel);
    flange.position.x = -3.72;
    hornGroup.add(flange);

    const wgApertureBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.44, 0.96),
      new THREE.MeshBasicMaterial({ color: 0x05080f })
    );
    wgApertureBack.position.x = -3.83;
    hornGroup.add(wgApertureBack);

    for (const fy of [-0.74, 0.74]) {
      for (const fz of [-0.74, 0.74]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 6), mats.gold);
        bolt.rotation.z = Math.PI * 0.5;
        bolt.position.set(-3.72, fy, fz);
        hornGroup.add(bolt);
      }
    }

    // 2. WR-90 Waveguide Neck + Rectangular-to-Circular Transition Collar
    const wgNeck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 1.18), mats.steel);
    wgNeck.position.x = -3.22; hornGroup.add(wgNeck);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.32, 32), mats.steel);
    collar.rotation.z = Math.PI * 0.5; collar.position.x = -2.65; hornGroup.add(collar);

    // 3. Thick-Walled Conical Horn Shell via LatheGeometry (Exact 39.81° Flare + Rolled Lip!)
    // Profile in (radius, y) rotated around X axis after orienting
    const outerPts = [
      new THREE.Vector2(0.56, -2.50),
      new THREE.Vector2(0.62, -2.50),
      new THREE.Vector2(0.62, -2.00),
      new THREE.Vector2(2.08, 2.05),
      new THREE.Vector2(2.22, 2.05), // Machined Aperture Rim Collar
      new THREE.Vector2(2.22, 2.24),
      new THREE.Vector2(1.98, 2.24),
    ];
    const outerGeo = new THREE.LatheGeometry(outerPts, 64);
    const outerShell = new THREE.Mesh(outerGeo, mats.anodizedSlate);
    outerShell.rotation.z = -Math.PI * 0.5;
    outerShell.castShadow = true;
    hornGroup.add(outerShell);

    // Gleaming Silver-Plated Conical Interior Cavity
    const innerPts = [
      new THREE.Vector2(0.52, -2.50),
      new THREE.Vector2(0.52, -1.98),
      new THREE.Vector2(1.98, 2.24),
    ];
    const innerGeo = new THREE.LatheGeometry(innerPts, 64);
    const innerShell = new THREE.Mesh(innerGeo, mats.silverCavity);
    innerShell.rotation.z = -Math.PI * 0.5;
    hornGroup.add(innerShell);

    // 4. Wavefront Mode (Collimated 3D Emerald Rings) vs True Balanis Bessel 3D Gain Lobe!
    const waves = [];
    for (let i = 0; i < 5; i++) {
      const w = new THREE.Mesh(
        new THREE.TorusGeometry(1.92, 0.036, 14, 56),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.72 })
      );
      w.rotation.y = Math.PI * 0.5;
      hornGroup.add(w);
      waves.push(w);
    }

    const gainLobe = buildConicalHornPatternMesh();
    gainLobe.position.x = 2.15;
    gainLobe.visible = false;
    hornGroup.add(gainLobe);

    const orbit = { yaw: -0.44, pitch: 0.18 };
    attachDragOrbit(cHorn, orbit);
    let rfMode = 'waves', t = 0;

    controllers.setHornFinish = (finish) => {
      outerShell.material = finish === 'brass' ? mats.gold : mats.anodizedSlate;
    };
    controllers.setHornRFMode = (mode) => {
      rfMode = mode;
      gainLobe.visible = mode === 'pattern';
      waves.forEach((w) => { w.visible = mode === 'waves'; });
    };

    const tick = () => {
      requestAnimationFrame(tick);
      if (getActiveSlideIndex() !== 15) return;
      t += 0.014;
      if (rfMode === 'waves') {
        waves.forEach((w, i) => {
          const p = (t * 0.48 + i / 5) % 1;
          w.position.x = 2.3 + p * 3.1;
          w.scale.setScalar(0.98 + p * 0.34);
          w.material.opacity = (1 - p) * 0.75;
        });
      }
      stepOrbitDamping(orbit);
      camera.position.set(0.35 * orbit.zoom, 1.45 * orbit.zoom, 11.2 * orbit.zoom);
      camera.lookAt(0.45, 0, 0);
      hornGroup.rotation.y = orbit.yaw + Math.sin(t * 0.32) * 0.12;
      hornGroup.rotation.x = orbit.pitch;
      renderer.render(scene, camera);
    };
    tick();
  }

  return controllers;
}
