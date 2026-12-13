/**
 * ============================================================================
 * STICKMAN 3D HARDWARE INTERACTION ACTORS (ACTION -> REACTION OVERLAY)
 * Mounts lightweight transparent 2D canvases cleanly on Slides 3, 12, and 16
 * so the articulated Stickman physically reacts to sliders & hardware toggles:
 *  - Slide 3  (14.38): Operates mechanical height jack / winds inductor coil
 *  - Slide 12 (14.14): Carves copper inset with gold sparks & celebrates VSWR=1
 *  - Slide 16 (13.27): Pulls WR-90 RF power lever & braces from 20 dB recoil
 * Stays calm at stage edge when idle so 3D hardware remains unobstructed.
 * ============================================================================
 */
import { drawArticulatedStickman } from './stickmanTransitions.js';
import { soundFX } from './soundEngine.js';
import gsap from 'gsap';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function spawnParticles(list, x, y, count, color, speed = 4.5, upBias = 2.0) {
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
    const spd = speed * (0.45 + Math.random() * 0.85);
    list.push({
      x,
      y,
      vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 2.2,
      vy: Math.sin(ang) * spd - upBias,
      r: 2.2 + Math.random() * 2.6,
      life: 1.0,
      decay: 0.032 + Math.random() * 0.024,
      color,
    });
  }
}

function stepAndDrawParticles(ctx, list, gravity = 0.22) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += gravity;
    p.life -= p.decay;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function initStickman3DActors(getActiveSlideIndex) {
  const api = {
    onProbeAdjust: () => {},
    onProbeMode: () => {},
    onInsetCarve: () => {},
    onHornRFMode: () => {},
    onHornFinish: () => {},
  };

  /* --------------------------------------------------------------------------
     SLIDE 3 (idx 2): 14.38 PROBE JACK & COIL OPERATOR
     -------------------------------------------------------------------------- */
  const c3 = document.getElementById('actor-s3');
  if (c3) {
    c3.width = 1040;
    c3.height = 520;
    const ctx = c3.getContext('2d');
    const st = {
      phase: 0,
      action: 'idle', // 'idle' | 'jack' | 'caliper' | 'coil' | 'reset'
      timer: 0,
      hFrac: 0.35,
      dFrac: 0.35,
      sparks: [],
    };

    api.onProbeAdjust = (h, d, kind = 'h') => {
      st.hFrac = clamp((h - 0.08) / (0.32 - 0.08), 0, 1);
      st.dFrac = clamp((d - 0.04) / (0.22 - 0.04), 0, 1);
      st.action = kind === 'd' ? 'caliper' : 'jack';
      st.timer = 1.1;
      spawnParticles(st.sparks, 138, 428 - st.hFrac * 44, 5, kind === 'd' ? '#60A5FA' : '#F0C475', 3.4, 1.5);
    };

    api.onProbeMode = (mode) => {
      st.action = mode === 'coil' ? 'coil' : mode === 'reset' ? 'reset' : 'jack';
      st.timer = mode === 'coil' ? 2.0 : 1.3;
      spawnParticles(
        st.sparks,
        142,
        408,
        mode === 'reset' ? 14 : 9,
        mode === 'reset' ? '#4ADE80' : '#F59E0B',
        4.6,
        2.4
      );
    };

    const draw = () => {
      requestAnimationFrame(draw);
      if (getActiveSlideIndex() !== 3) return;
      st.phase += st.timer > 0 ? 0.22 : 0.055;
      if (st.timer > 0) {
        st.timer = Math.max(0, st.timer - 0.016);
        if (st.timer === 0) st.action = 'idle';
      }

      ctx.clearRect(0, 0, c3.width, c3.height);

      // Subtle dark-stage bench rail at bottom-left corner
      const baseX = 105;
      const baseY = 478;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, baseY + 6);
      ctx.lineTo(220, baseY + 6);
      ctx.stroke();

      // Mechanical miniature scissor jack beside the substrate responding to h
      const jackX = 166;
      const jackH = 26 + st.hFrac * 52;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(jackX - 18, baseY + 2);
      ctx.lineTo(jackX + 18, baseY - jackH);
      ctx.moveTo(jackX + 18, baseY + 2);
      ctx.lineTo(jackX - 18, baseY - jackH);
      ctx.stroke();
      ctx.fillStyle = '#E2984B';
      ctx.fillRect(jackX - 24, baseY - jackH - 6, 48, 7);
      ctx.fillStyle = '#475569';
      ctx.fillRect(jackX - 22, baseY, 44, 6);

      // Optional glowing copper wire winding cue when Inductor Model is active
      if (st.action === 'coil') {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let i = 0; i <= 28; i++) {
          const u = i / 28;
          const cx = jackX + Math.sin(u * Math.PI * 6 + st.phase) * 14;
          const cy = baseY - 12 - u * 64;
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }

      const pose =
        st.action === 'jack' ? 'push'
          : st.action === 'coil' ? 'lift'
          : st.action === 'caliper' ? 'point'
          : st.action === 'reset' ? 'celebrate'
          : 'idle';
      const emotion =
        st.action === 'reset' ? 'happy'
          : st.action === 'jack' || st.action === 'coil' ? 'effort'
          : 'focus';

      drawArticulatedStickman(ctx, {
        x: baseX,
        y: baseY,
        scale: 0.68,
        facing: 1,
        pose,
        phase: st.phase,
        ink: '#F1F5F9',
        accent: st.action === 'reset' ? '#4ADE80' : '#60A5FA',
        headFill: '#101827',
        emotion,
        gloves: st.action !== 'idle',
      });

      stepAndDrawParticles(ctx, st.sparks, 0.2);
    };
    draw();
  }

  /* --------------------------------------------------------------------------
     SLIDE 12 (idx 11): 14.14 INSET COPPER CARVER & MATCH CELEBRATION
     -------------------------------------------------------------------------- */
  const c12 = document.getElementById('actor-s12');
  if (c12) {
    c12.width = 1140;
    c12.height = 460;
    const ctx = c12.getContext('2d');
    const st = {
      phase: 0,
      x: 112,
      targetX: 112,
      action: 'idle', // 'idle' | 'carve' | 'match'
      timer: 0,
      lastY0: 0,
      matched: false,
      sparks: [],
      pulseRing: 0,
    };

    api.onInsetCarve = (y0, matched, snapped = false) => {
      const delta = Math.abs(y0 - st.lastY0);
      st.lastY0 = y0;
      const frac = clamp(y0 / 0.44, 0, 1);
      st.targetX = 95 + frac * 170;

      if (matched && (!st.matched || snapped)) {
        st.action = 'match';
        st.timer = 1.9;
        st.pulseRing = 1.0;
        spawnParticles(st.sparks, st.targetX + 34, 345, 22, '#4ADE80', 5.8, 3.2);
        spawnParticles(st.sparks, st.targetX + 34, 345, 10, '#F0C475', 4.4, 2.5);
      } else if (delta > 0.0005 || snapped) {
        st.action = 'carve';
        st.timer = 0.95;
        spawnParticles(st.sparks, st.targetX + 46, 370, 6, '#F5B95B', 4.6, 2.2);
      }
      st.matched = matched;
    };

    const draw = () => {
      requestAnimationFrame(draw);
      if (getActiveSlideIndex() !== 12) return;
      st.phase += st.timer > 0 ? 0.28 : 0.055;
      st.x += (st.targetX - st.x) * 0.14;

      if (st.timer > 0) {
        st.timer = Math.max(0, st.timer - 0.016);
        if (st.timer === 0) st.action = 'idle';
      }
      if (st.pulseRing > 0) st.pulseRing = Math.max(0, st.pulseRing - 0.024);

      ctx.clearRect(0, 0, c12.width, c12.height);
      const floorY = 422;

      // Subtle graduated inset ruler along bottom-left edge of viewport
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(42, floorY + 6);
      ctx.lineTo(315, floorY + 6);
      ctx.stroke();

      // Exact 0.2418 cm target tick on the ruler
      const optX = 95 + (0.2418 / 0.44) * 170;
      ctx.fillStyle = st.matched ? '#4ADE80' : 'rgba(74,222,128,0.45)';
      ctx.fillRect(optX - 2, floorY - 4, 4, 14);

      // Emerald celebration ring on match lock
      if (st.pulseRing > 0) {
        ctx.strokeStyle = `rgba(74, 222, 128, ${st.pulseRing * 0.7})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(st.x + 12, floorY - 58, (1 - st.pulseRing) * 95 + 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Micro-carving chisel held forward when carving
      if (st.action === 'carve') {
        const vib = Math.sin(st.phase * 3.2) * 3;
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(st.x + 20, floorY - 62 + vib);
        ctx.lineTo(st.x + 64, floorY - 56 - vib);
        ctx.stroke();
        ctx.fillStyle = '#F5B95B';
        ctx.beginPath();
        ctx.arc(st.x + 66, floorY - 56 - vib, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const moving = Math.abs(st.targetX - st.x) > 8;
      const pose =
        st.action === 'match' ? 'celebrate'
          : st.action === 'carve' ? 'push'
          : moving ? 'run'
          : 'idle';
      const emotion =
        st.action === 'match' ? 'happy'
          : st.action === 'carve' ? 'effort'
          : 'focus';

      drawArticulatedStickman(ctx, {
        x: st.x,
        y: floorY,
        scale: 0.66,
        facing: 1,
        pose,
        phase: st.phase,
        ink: '#F1F5F9',
        accent: st.matched ? '#4ADE80' : '#E2984B',
        headFill: '#101827',
        emotion,
        gloves: st.action !== 'idle',
      });

      stepAndDrawParticles(ctx, st.sparks, 0.24);
    };
    draw();
  }

  /* --------------------------------------------------------------------------
     SLIDE 16 (idx 15): 13.27 WR-90 RF LEVER & 20 dB RECOIL OPERATOR
     -------------------------------------------------------------------------- */
  const c16 = document.getElementById('actor-s16');
  if (c16) {
    c16.width = 980;
    c16.height = 560;
    const ctx = c16.getContext('2d');
    const st = {
      phase: 0,
      x: 112,
      targetX: 112,
      leverAngle: -0.55,
      targetLever: -0.55,
      action: 'idle', // 'idle' | 'blast' | 'polish' | 'waves'
      timer: 0,
      windLines: [],
      sparks: [],
    };

    api.onHornRFMode = (mode) => {
      if (mode === 'pattern') {
        st.targetLever = 0.62;
        st.action = 'blast';
        st.timer = 1.9;
        st.targetX = 76; // steps back from 20 dB (100x) beam recoil!
        spawnParticles(st.sparks, 178, 430, 16, '#F5B95B', 5.2, 1.8);
      } else {
        st.targetLever = -0.55;
        st.action = 'waves';
        st.timer = 1.1;
        st.targetX = 112;
        spawnParticles(st.sparks, 178, 430, 10, '#4ADE80', 4.2, 1.6);
      }
    };

    api.onHornFinish = (finish) => {
      st.action = 'polish';
      st.timer = 1.15;
      st.targetX = 118;
      spawnParticles(st.sparks, 185, 412, 14, finish === 'brass' ? '#F0C475' : '#93C5FD', 4.4, 2.0);
    };

    const draw = () => {
      requestAnimationFrame(draw);
      if (getActiveSlideIndex() !== 16) return;
      st.phase += st.timer > 0 ? 0.25 : 0.055;
      st.leverAngle += (st.targetLever - st.leverAngle) * 0.16;
      st.x += (st.targetX - st.x) * 0.14;

      if (st.timer > 0) {
        st.timer = Math.max(0, st.timer - 0.016);
        if (st.timer === 0) {
          st.action = 'idle';
          st.targetX = 112;
        }
      }

      ctx.clearRect(0, 0, c16.width, c16.height);
      const floorY = 516;

      // Subtle bench line
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, floorY + 6);
      ctx.lineTo(228, floorY + 6);
      ctx.stroke();

      // Physical RF Waveguide Power Switch Lever beside the WR-90 Flange
      const pivX = 176;
      const pivY = floorY - 2;
      ctx.save();
      ctx.translate(pivX, pivY);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-18, -8, 36, 12);
      ctx.rotate(st.leverAngle);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -64);
      ctx.stroke();
      ctx.fillStyle = st.leverAngle > 0 ? '#E2984B' : '#4ADE80';
      ctx.beginPath();
      ctx.arc(0, -68, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp 20 dB recoil air streaks during pattern activation
      if (st.action === 'blast' && st.timer > 0.7) {
        ctx.strokeStyle = 'rgba(245, 185, 91, 0.55)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 3; i++) {
          const sx = 152 - ((st.phase * 18 + i * 28) % 80);
          const sy = floorY - 88 + i * 26;
          ctx.beginPath();
          ctx.moveTo(sx + 26, sy);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
      }

      const pose =
        st.action === 'blast' ? (st.timer > 1.3 ? 'pull' : 'push')
          : st.action === 'polish' ? 'point'
          : st.action === 'waves' ? 'pull'
          : 'idle';
      const emotion =
        st.action === 'blast' ? 'effort'
          : st.action === 'polish' || st.action === 'waves' ? 'happy'
          : 'focus';
      const tilt = st.action === 'blast' && st.timer <= 1.3 ? -0.16 : 0;

      drawArticulatedStickman(ctx, {
        x: st.x,
        y: floorY,
        scale: 0.68,
        facing: 1,
        pose,
        phase: st.phase,
        ink: '#F1F5F9',
        accent: st.leverAngle > 0 ? '#F0C475' : '#4ADE80',
        headFill: '#101827',
        emotion,
        gloves: st.action !== 'idle',
        tilt,
      });

      stepAndDrawParticles(ctx, st.sparks, 0.18);
    };
    draw();
  }

  return api;
}

/* ============================================================================
   SLIDE 2 (idx 1): PRESENTED BY — ARTICULATED STICKMAN ENTRANCE & MAHMOUD
   FULL-STAGE SUPERMAN CARRY + SCREEN CRACK + 10 GHz ANTENNA TRANSFORMATION!
   ============================================================================ */
export function initTeamRosterStickman(getActiveSlideIndex) {
  const slideEl = document.getElementById('slide-team-roster');
  const canvas = document.getElementById('team-stick-canvas');
  const fxCanvas = document.getElementById('team-hero-fx');
  const mahmoudSlot = document.getElementById('mahmoud-slot');
  const cards = Array.from(document.querySelectorAll('.team-row-card'));
  if (!canvas || !fxCanvas || !cards.length) return { onEnter: () => {} };

  const orderedCards = [...cards].sort(
    (a, b) => parseInt(a.dataset.teamIdx, 10) - parseInt(b.dataset.teamIdx, 10)
  );
  const mahmoudCard = orderedCards[0];

  canvas.width = 1768;
  canvas.height = 164;
  const ctx = canvas.getContext('2d');

  fxCanvas.width = 1920;
  fxCanvas.height = 1080;
  const fx = fxCanvas.getContext('2d');

  // Exact measured center of Mahmoud's card inside the 1920x1080 slide coordinate space
  const CARD_HOME_X = 1410.5;
  const CARD_HOME_Y = 262.7;

  const st = {
    x: 1620,
    targetX: 884,
    y: 136,
    facing: -1,
    pose: 'idle',
    emotion: 'happy',
    phase: 0,
    gloves: false,
    introActive: false,
    introElapsed: 0,
    // Mahmoud Full-Stage Superman Show state
    heroMode: false,
    heroTime: 0,
    supX: 1380,
    supY: 940,
    supFacing: -1,
    supTilt: 0,
    supMode: 'fly', // 'fly' | 'carry' | 'orbit'
    cardDx: 0,
    cardDy: 0,
    cardRot: 0,
    cardScale: 1,
    antennaMode: false,
    lastCrackCycle: -1,
    screenShake: 0,
    cracks: [],
    shards: [],
    rfWaves: [],
    sonicRings: [],
    sparks: [],
  };

  function spawnGlassCrack(cx, cy) {
    const branches = [];
    const n = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const baseAng = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35;
      const pts = [[0, 0]];
      let curX = 0, curY = 0;
      const segs = 3 + Math.floor(Math.random() * 3);
      for (let s = 0; s < segs; s++) {
        const len = 26 + Math.random() * 42;
        const a = baseAng + (Math.random() - 0.5) * 0.42;
        curX += Math.cos(a) * len;
        curY += Math.sin(a) * len;
        pts.push([curX, curY]);
      }
      branches.push(pts);
    }
    st.cracks.push({ x: cx, y: cy, branches, life: 1.0 });

    // Flying crystalline glass shards
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 9.5;
      st.shards.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 3.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.28,
        size: 6 + Math.random() * 11,
        life: 1.0,
        color: i % 3 === 0 ? '#93C5FD' : i % 3 === 1 ? '#FFFFFF' : '#FACC15',
      });
    }
  }

  function drawSupermanFull(c, x, y, facing, phase, mode = 'fly', scale = 0.72) {
    c.save();
    c.translate(x, y);
    c.scale(facing * scale, scale);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const wave1 = Math.sin(phase * 4.2) * 16;
    const wave2 = Math.cos(phase * 3.5) * 20;

    if (mode === 'carry') {
      // Heroic upright/leaning flight pose lifting Mahmoud's card overhead with BOTH hands!
      c.rotate(0.08 * Math.sin(phase * 2));
      // Crimson Superman cape streaming dramatically below/behind shoulders
      const capeGrad = c.createLinearGradient(-130, 10, 15, -35);
      capeGrad.addColorStop(0, '#991B1B');
      capeGrad.addColorStop(0.55, '#DC2626');
      capeGrad.addColorStop(1, '#EF4444');
      c.fillStyle = capeGrad;
      c.beginPath();
      c.moveTo(-6, -42);
      c.bezierCurveTo(-55, -24 + wave1 * 0.4, -108, 12 + wave2, -148, 36 + wave1);
      c.lineTo(-116, 74 + wave2 * 0.6);
      c.bezierCurveTo(-68, 42 + wave1 * 0.4, -28, 14, 4, -26);
      c.closePath();
      c.fill();

      // Trailing flying legs swept back dynamically
      c.strokeStyle = '#3B5275';
      c.lineWidth = 8.5;
      c.beginPath();
      c.moveTo(0, 14); c.lineTo(-34, 52); c.lineTo(-68, 72 + Math.sin(phase * 3) * 6);
      c.stroke();

      c.strokeStyle = '#0E1C36';
      c.lineWidth = 9.5;
      c.beginPath();
      c.moveTo(0, 14); c.quadraticCurveTo(6, -12, 4, -44); // spine
      c.moveTo(0, 14); c.lineTo(-12, 58); c.lineTo(-36, 92 + Math.cos(phase * 3) * 6); // front leg
      // BOTH ARMS raised strongly overhead gripping the underside of Mahmoud's card!
      c.moveTo(4, -44); c.lineTo(-32, -72); c.lineTo(-40, -104);
      c.moveTo(4, -44); c.lineTo(42, -72); c.lineTo(50, -104);
      c.stroke();

      // Blue/Gold chest emblem
      c.fillStyle = '#1D5BFF'; c.strokeStyle = '#FACC15'; c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-8, -34); c.lineTo(14, -34); c.lineTo(18, -24); c.lineTo(3, -12); c.lineTo(-12, -24);
      c.closePath(); c.fill(); c.stroke();

      // Crimson-gold power hands locked onto bottom edge of card!
      for (const [hx, hy] of [[-40, -104], [50, -104]]) {
        c.fillStyle = '#DC2626'; c.strokeStyle = '#FACC15'; c.lineWidth = 3;
        c.beginPath(); c.arc(hx, hy, 11.5, 0, Math.PI * 2); c.fill(); c.stroke();
      }

      // Head grinning upward proudly!
      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0E1C36'; c.lineWidth = 6.5;
      c.beginPath(); c.arc(6, -68, 22, 0, Math.PI * 2); c.fill(); c.stroke();
      // Superman forehead curl
      c.lineWidth = 3.5; c.beginPath(); c.arc(18, -86, 7, 0.2 * Math.PI, 1.35 * Math.PI); c.stroke();
      // Eyes & big proud grin
      c.fillStyle = '#0E1C36';
      c.beginPath(); c.arc(10, -71, 2.8, 0, Math.PI * 2); c.arc(20, -71, 2.8, 0, Math.PI * 2); c.fill();
      c.lineWidth = 2.6; c.beginPath(); c.arc(14, -63, 6.5, 0.12 * Math.PI, 0.85 * Math.PI); c.stroke();
    } else {
      // Classic horizontal Superman flight (Launch / Orbiting Antenna!)
      c.rotate(-0.14 + Math.sin(phase * 1.4) * 0.05);
      const capeGrad = c.createLinearGradient(-150, -10, 18, 0);
      capeGrad.addColorStop(0, '#991B1B');
      capeGrad.addColorStop(0.55, '#DC2626');
      capeGrad.addColorStop(1, '#EF4444');
      c.fillStyle = capeGrad;
      c.beginPath();
      c.moveTo(14, -10);
      c.bezierCurveTo(-36, -34 + wave1 * 0.5, -102, -46 + wave2, -162, -22 + wave1);
      c.lineTo(-148, 22 + wave2 * 0.7);
      c.bezierCurveTo(-92, 16 + wave1 * 0.5, -34, 10, 12, 4);
      c.closePath();
      c.fill();

      c.strokeStyle = 'rgba(250, 204, 21, 0.55)'; c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(12, -8); c.bezierCurveTo(-40, -28 + wave1 * 0.4, -100, -38 + wave2 * 0.9, -156, -18 + wave1);
      c.stroke();

      c.strokeStyle = '#3B5275'; c.lineWidth = 8.5;
      c.beginPath();
      c.moveTo(-48, 4); c.lineTo(-96, 16 + Math.sin(phase * 2) * 4); c.lineTo(-140, 12);
      c.moveTo(12, -4); c.lineTo(-18, 18); c.lineTo(-42, 14);
      c.stroke();

      c.strokeStyle = '#0E1C36'; c.lineWidth = 9.5;
      c.beginPath();
      c.moveTo(-48, 4); c.quadraticCurveTo(-18, -6, 16, -6);
      c.moveTo(-48, 4); c.lineTo(-98, 2); c.lineTo(-146, -2 + Math.cos(phase * 2) * 4);
      c.moveTo(16, -6); c.lineTo(64, -14); c.lineTo(110, -18);
      c.stroke();

      c.fillStyle = '#1D5BFF'; c.strokeStyle = '#FACC15'; c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-10, -14); c.lineTo(6, -14); c.lineTo(12, -4); c.lineTo(-2, 8); c.lineTo(-16, -4);
      c.closePath(); c.fill(); c.stroke();

      c.fillStyle = '#DC2626'; c.strokeStyle = '#FACC15'; c.lineWidth = 3;
      c.beginPath(); c.arc(112, -18, 11.5, 0, Math.PI * 2); c.fill(); c.stroke();

      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0E1C36'; c.lineWidth = 6.5;
      c.beginPath(); c.arc(38, -22, 22, 0, Math.PI * 2); c.fill(); c.stroke();
      c.lineWidth = 3.5; c.beginPath(); c.arc(54, -36, 7, 0.2 * Math.PI, 1.35 * Math.PI); c.stroke();

      c.fillStyle = '#0E1C36';
      c.beginPath(); c.arc(43, -24, 2.8, 0, Math.PI * 2); c.arc(52, -24, 2.8, 0, Math.PI * 2); c.fill();
      c.lineWidth = 2.6; c.beginPath(); c.arc(47, -17, 6.5, 0.12 * Math.PI, 0.85 * Math.PI); c.stroke();
    }

    c.restore();
  }

  function resetMahmoudCardSmooth() {
    st.heroMode = false;
    st.antennaMode = false;
    st.screenShake = 0;
    mahmoudCard.classList.remove('hero-active', 'rf-antenna-mode');
    if (slideEl) slideEl.classList.remove('hero-stage-active');
    gsap.to(mahmoudCard, {
      x: 0,
      y: 0,
      rotation: 0,
      scale: 1,
      duration: 0.45,
      ease: 'back.out(1.4)',
      clearProps: 'transform',
    });
    if (slideEl) slideEl.style.transform = '';
  }

  const triggerEntrance = () => {
    st.introActive = true;
    st.heroMode = false;
    st.antennaMode = false;
    st.cracks = [];
    st.shards = [];
    st.rfWaves = [];
    st.sonicRings = [];
    st.introElapsed = 0;
    st.x = 1660;
    st.targetX = 1280;
    st.y = 136;
    st.facing = -1;
    st.pose = 'run';
    st.gloves = true;
    mahmoudCard.classList.remove('hero-active', 'rf-antenna-mode');
    if (slideEl) slideEl.classList.remove('hero-stage-active');
    gsap.set(mahmoudCard, { clearProps: 'transform' });

    gsap.killTweensOf(orderedCards);
    gsap.fromTo(
      orderedCards,
      { opacity: 0.12, x: 20, scale: 0.985 },
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.28,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        onStart: () => {
          spawnParticles(st.sparks, 1320, 112, 10, '#1D5BFF', 3.6, 1.8);
        },
      }
    );
  };

  // Hover on Mahmoud's FIXED SLOT keeps Superman show uninterrupted even while card flies across screen!
  if (mahmoudSlot) {
    mahmoudSlot.addEventListener('mouseenter', () => {
      st.introActive = false;
      st.heroMode = true;
      st.heroTime = 0;
      st.lastCrackCycle = -1;
      st.antennaMode = false;
      st.supX = st.x + 76;
      st.supY = 935;
      st.cardDx = 0;
      st.cardDy = 0;
      st.cardRot = 0;
      gsap.killTweensOf(mahmoudCard);
      mahmoudCard.classList.add('hero-active');
      if (slideEl) slideEl.classList.add('hero-stage-active');
      soundFX.play('lock', 0.95);
      st.sonicRings.push({ x: st.supX, y: st.supY, rx: 14, ry: 24, life: 1.0 });
      spawnParticles(st.sparks, st.supX, st.supY, 18, '#FACC15', 5.5, 2.5);
    });

    mahmoudSlot.addEventListener('mouseleave', () => {
      resetMahmoudCardSmooth();
      st.x = clamp(st.supX - 76, 180, 1600);
      st.targetX = 884;
      st.pose = 'celebrate';
      setTimeout(() => {
        if (!st.heroMode && !st.introActive) {
          st.pose = 'idle';
          st.gloves = false;
        }
      }, 450);
    });
  }

  // Polite hover pointer on other 7 students (02..08)
  orderedCards.slice(1).forEach((card) => {
    const idx = parseInt(card.dataset.teamIdx, 10);
    card.addEventListener('mouseenter', () => {
      if (st.heroMode) resetMahmoudCardSmooth();
      st.introActive = false;
      const isRightCol = idx < 4;
      st.targetX = isRightCol ? 1320 : 448;
      st.pose = 'point';
      st.emotion = 'happy';
      st.gloves = true;
      soundFX.play('tick', 0.7);
      spawnParticles(st.sparks, st.targetX, 78, 6, idx < 4 ? '#1D5BFF' : '#14804A', 2.8, 1.5);
    });
    card.addEventListener('mouseleave', () => {
      if (!st.introActive && !st.heroMode) {
        st.targetX = 884;
        st.pose = 'idle';
        st.gloves = false;
      }
    });
  });

  let lastT = performance.now();
  const loop = (now = performance.now()) => {
    requestAnimationFrame(loop);
    const dt = clamp((now - lastT) / 1000, 0.004, 0.08);
    lastT = now;
    if (getActiveSlideIndex() !== 1) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    const floorY = 136;
    ctx.strokeStyle = st.heroMode ? 'rgba(29, 91, 255, 0.25)' : 'rgba(20, 27, 41, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, floorY + 2);
    ctx.lineTo(1728, floorY + 2);
    ctx.stroke();

    // Fade residual cracks/shards/waves smoothly even after mouseleave!
    for (let i = st.cracks.length - 1; i >= 0; i--) {
      const cr = st.cracks[i];
      cr.life -= dt * (st.heroMode ? 0.24 : 2.2);
      if (cr.life <= 0) { st.cracks.splice(i, 1); continue; }
      fx.save();
      fx.translate(cr.x, cr.y);
      fx.globalAlpha = clamp(cr.life, 0, 1);
      // Impact starburst core
      fx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      fx.beginPath(); fx.arc(0, 0, 10, 0, Math.PI * 2); fx.fill();
      // Jagged glass crack veins + concentric spiderweb shatter rings
      fx.strokeStyle = '#0E1C36';
      fx.lineWidth = 2.4;
      for (const br of cr.branches) {
        fx.beginPath();
        br.forEach(([bx, by], idx) => (idx === 0 ? fx.moveTo(bx, by) : fx.lineTo(bx, by)));
        fx.stroke();
      }
      // Spiderweb cross-fracture rings connecting adjacent crack rays
      fx.strokeStyle = 'rgba(14, 28, 54, 0.72)';
      fx.lineWidth = 1.5;
      for (const ringSeg of [1, 2]) {
        fx.beginPath();
        for (let b = 0; b <= cr.branches.length; b++) {
          const pt = cr.branches[b % cr.branches.length][ringSeg];
          if (!pt) continue;
          if (b === 0) fx.moveTo(pt[0], pt[1]);
          else fx.lineTo(pt[0], pt[1]);
        }
        fx.stroke();
      }
      // Subtle blue/white glass specular highlight offset
      fx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
      fx.lineWidth = 1.2;
      for (const br of cr.branches) {
        fx.beginPath();
        br.forEach(([bx, by], idx) => (idx === 0 ? fx.moveTo(bx + 2, by + 2) : fx.lineTo(bx + 2, by + 2)));
        fx.stroke();
      }
      fx.restore();
    }

    for (let i = st.shards.length - 1; i >= 0; i--) {
      const sh = st.shards[i];
      sh.x += sh.vx; sh.y += sh.vy; sh.vy += 0.32; sh.rot += sh.vrot;
      sh.life -= dt * 1.1;
      if (sh.life <= 0) { st.shards.splice(i, 1); continue; }
      fx.save();
      fx.translate(sh.x, sh.y); fx.rotate(sh.rot);
      fx.globalAlpha = sh.life;
      fx.fillStyle = sh.color; fx.strokeStyle = '#0E1C36'; fx.lineWidth = 1.2;
      fx.beginPath();
      fx.moveTo(0, -sh.size); fx.lineTo(sh.size * 0.7, sh.size * 0.5); fx.lineTo(-sh.size * 0.6, sh.size * 0.7);
      fx.closePath(); fx.fill(); fx.stroke();
      fx.restore();
    }

    for (let i = st.rfWaves.length - 1; i >= 0; i--) {
      const w = st.rfWaves[i];
      w.rx += dt * 340;
      w.ry += dt * 210;
      w.life -= dt * 0.92;
      if (w.life <= 0) { st.rfWaves.splice(i, 1); continue; }
      fx.strokeStyle = w.color.replace('ALPHA', (w.life * 0.78).toFixed(2));
      fx.lineWidth = 3.5 * w.life + 1;
      fx.beginPath();
      fx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, Math.PI * 2);
      fx.stroke();
    }

    for (let i = st.sonicRings.length - 1; i >= 0; i--) {
      const r = st.sonicRings[i];
      r.rx += dt * 55; r.ry += dt * 95; r.life -= dt * 1.8;
      if (r.life <= 0) { st.sonicRings.splice(i, 1); continue; }
      fx.strokeStyle = `rgba(29, 91, 255, ${r.life * 0.6})`;
      fx.lineWidth = 3;
      fx.beginPath(); fx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2); fx.stroke();
    }

    if (st.heroMode) {
      st.heroTime += dt;
      st.phase += dt * 8.0;

      // Repeating 5.8s 3-Act Choreography Loop while mouse remains over Mahmoud's slot!
      const cycleIdx = Math.floor(st.heroTime / 5.8);
      const t = st.heroTime % 5.8;

      if (t < 0.48) {
        // ACT 1: Rocket Launch upward straight into the bottom of Mahmoud's card!
        const u = clamp(t / 0.48, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        st.supMode = 'fly';
        st.supX = CARD_HOME_X + (1 - ease) * 120;
        st.supY = 920 - ease * (920 - (CARD_HOME_Y + 120));
        st.supFacing = -1;
        st.antennaMode = false;
        mahmoudCard.classList.remove('rf-antenna-mode');
        mahmoudCard.classList.add('hero-active');

        if (u > 0.85 && st.lastCrackCycle !== cycleIdx * 10 + 1) {
          st.lastCrackCycle = cycleIdx * 10 + 1;
          st.screenShake = 10;
          soundFX.play('pop', 0.9);
          spawnParticles(st.sparks, CARD_HOME_X, CARD_HOME_Y + 60, 24, '#FACC15', 6.5, 2.0);
          spawnParticles(st.sparks, CARD_HOME_X, CARD_HOME_Y + 60, 14, '#1D5BFF', 5.8, 1.8);
        }
        st.cardDx = 0;
        st.cardDy = u > 0.85 ? -18 : 0;
        st.cardRot = u > 0.85 ? -3 : 0;
        st.cardScale = 1.03;
      } else if (t < 3.15) {
        // ACT 2: Superman LIFTS Mahmoud's card overhead, swoops it Left & Right, and SLAMS the screen edge with Glass Crack FX!
        const u = t - 0.48; // 0 .. 2.67s
        st.supMode = 'carry';
        st.antennaMode = false;
        mahmoudCard.classList.remove('rf-antenna-mode');

        // Smooth wide sweeping sway carrying the card left -> slam -> right -> center!
        let targetDx = 0, targetDy = -12, targetRot = 0;
        if (u < 0.72) {
          // Slam hard to the LEFT edge of the screen!
          const k = Math.sin((u / 0.72) * Math.PI * 0.5);
          targetDx = -860 * k;
          targetDy = 115 * k + Math.sin(u * 9) * 14;
          targetRot = -9 * k;
          st.supFacing = -1;
        } else if (u < 1.55) {
          // Screen-crack impact right at u ≈ 0.72, then swoop all the way to the RIGHT!
          if (st.lastCrackCycle !== cycleIdx * 10 + 2) {
            st.lastCrackCycle = cycleIdx * 10 + 2;
            st.screenShake = 16;
            soundFX.play('pop', 1.0);
            spawnGlassCrack(165, CARD_HOME_Y + 118);
          }
          const k = (u - 0.72) / 0.83;
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          targetDx = -860 + 960 * e;
          targetDy = 115 + Math.sin(k * Math.PI) * 90;
          targetRot = -9 + 17 * e;
          st.supFacing = 1;
        } else {
          // Second energetic bounce crack on right edge, then fly proudly to screen center!
          if (st.lastCrackCycle !== cycleIdx * 10 + 3) {
            st.lastCrackCycle = cycleIdx * 10 + 3;
            st.screenShake = 14;
            soundFX.play('pop', 0.95);
            spawnGlassCrack(1795, CARD_HOME_Y + 125);
          }
          const k = clamp((u - 1.55) / 1.12, 0, 1);
          const e = 1 - Math.pow(1 - k, 3);
          targetDx = 100 - 540 * e; // lands centered at X ≈ 960!
          targetDy = 115 + 150 * e; // lands centered at Y ≈ 523!
          targetRot = 8 * (1 - e);
          st.supFacing = -1;
        }

        st.cardDx += (targetDx - st.cardDx) * Math.min(1, dt * 14);
        st.cardDy += (targetDy - st.cardDy) * Math.min(1, dt * 14);
        st.cardRot += (targetRot - st.cardRot) * Math.min(1, dt * 14);
        st.cardScale = 1.04;

        // Lock Superman's raised hands squarely under Mahmoud's floating card bottom edge!
        st.supX = CARD_HOME_X + st.cardDx;
        st.supY = CARD_HOME_Y + st.cardDy + 158;

        // Heroic contrail sparks
        if (Math.random() < 0.65) {
          st.sparks.push({
            x: st.supX - st.supFacing * 40,
            y: st.supY + 18,
            vx: -st.supFacing * (4 + Math.random() * 4),
            vy: (Math.random() - 0.5) * 2.5,
            r: 2.5 + Math.random() * 2.5,
            life: 0.85,
            decay: 0.045,
            color: Math.random() < 0.5 ? '#FACC15' : '#1D5BFF',
          });
        }
      } else {
        // ACT 3 (3.15s .. 5.8s): 10 GHz MICROSTRIP ANTENNA TRANSFORMATION!
        // Mahmoud's card morphs into a live copper 10 GHz Microstrip Patch radiating RF waves while Superman orbits!
        const u = t - 3.15;
        st.supMode = 'fly';
        if (!st.antennaMode) {
          st.antennaMode = true;
          mahmoudCard.classList.add('rf-antenna-mode');
          soundFX.play('lock', 1.0);
          spawnParticles(st.sparks, 960, 520, 26, '#FACC15', 6.5, 1.5);
        }

        // Hover card majestically at center of slide with gentle RF levitation bob
        const centerDx = 960 - CARD_HOME_X;
        const centerDy = 505 - CARD_HOME_Y + Math.sin(u * 4.5) * 9;
        st.cardDx += (centerDx - st.cardDx) * Math.min(1, dt * 8);
        st.cardDy += (centerDy - st.cardDy) * Math.min(1, dt * 8);
        st.cardRot += (0 - st.cardRot) * Math.min(1, dt * 10);
        st.cardScale = 1.08 + Math.sin(u * 5) * 0.015;

        const antCx = CARD_HOME_X + st.cardDx;
        const antCy = CARD_HOME_Y + st.cardDy;

        // Draw authentic 10 GHz Microstrip Feed Line + Edge-Launch Gold SMA Connector attached cleanly to card's left edge!
        const edgeX = antCx - 468;
        // Threaded coaxial barrel + hex SMA body + solder collar
        fx.fillStyle = '#C99634'; fx.strokeStyle = '#6B340E'; fx.lineWidth = 2.2;
        fx.fillRect(edgeX - 134, antCy - 11, 32, 22); fx.strokeRect(edgeX - 134, antCy - 11, 32, 22);
        fx.fillStyle = '#EAB308';
        fx.fillRect(edgeX - 102, antCy - 19, 44, 38); fx.strokeRect(edgeX - 102, antCy - 19, 44, 38);
        // Thread lines on SMA barrel
        fx.strokeStyle = 'rgba(107, 52, 14, 0.55)'; fx.lineWidth = 1.5;
        for (let tx = edgeX - 128; tx <= edgeX - 108; tx += 6) {
          fx.beginPath(); fx.moveTo(tx, antCy - 10); fx.lineTo(tx, antCy + 10); fx.stroke();
        }
        // Copper 50-ohm microstrip feed line bridging cleanly from SMA straight into the copper patch!
        fx.fillStyle = '#D6823E'; fx.strokeStyle = '#7C3E10'; fx.lineWidth = 2;
        fx.fillRect(edgeX - 58, antCy - 10, 62, 20); fx.strokeRect(edgeX - 58, antCy - 10, 62, 20);
        fx.strokeStyle = '#4ADE80'; fx.lineWidth = 3.2;
        fx.beginPath();
        for (let wx = edgeX - 56; wx <= edgeX + 18; wx += 4) {
          const wy = antCy + Math.sin(wx * 0.22 - st.phase * 2.5) * 6;
          if (wx === edgeX - 56) fx.moveTo(wx, wy); else fx.lineTo(wx, wy);
        }
        fx.stroke();

        // Crisp 10 GHz Antenna Badge floating cleanly above Mahmoud's Rogers-framed patch!
        fx.fillStyle = '#0E1C36';
        fx.strokeStyle = '#FACC15';
        fx.lineWidth = 2.2;
        fx.beginPath(); fx.roundRect(antCx - 146, antCy - 136, 292, 36, 999); fx.fill(); fx.stroke();
        fx.fillStyle = '#FACC15';
        fx.font = '700 15px "Space Grotesk", sans-serif';
        fx.textAlign = 'center';
        fx.fillText('10 GHz PATCH ANTENNA  |  VSWR 1.00', antCx, antCy - 113);

        // Emit expanding 10 GHz EM radiation waves continuously from Mahmoud's card!
        if (Math.floor(u * 2.8) !== Math.floor((u - dt) * 2.8)) {
          st.rfWaves.push({
            x: antCx,
            y: antCy,
            rx: 380,
            ry: 70,
            life: 1.0,
            color: st.rfWaves.length % 2 === 0 ? 'rgba(29, 91, 255, ALPHA)' : 'rgba(20, 128, 74, ALPHA)',
          });
        }

        // Superman orbits heroically around Mahmoud's radiating 10 GHz antenna!
        const orbitAng = u * 3.1;
        const nextSupX = antCx + Math.cos(orbitAng) * 535;
        const nextSupY = antCy + Math.sin(orbitAng) * 195;
        st.supFacing = nextSupX >= st.supX ? 1 : -1;
        st.supX = nextSupX;
        st.supY = nextSupY;

        if (Math.random() < 0.7) {
          st.sparks.push({
            x: st.supX - st.supFacing * 55,
            y: st.supY,
            vx: -st.supFacing * 3.5,
            vy: (Math.random() - 0.5) * 2,
            r: 2.5 + Math.random() * 2.4,
            life: 0.85,
            decay: 0.045,
            color: Math.random() < 0.5 ? '#FACC15' : '#DC2626',
          });
        }
      }

      // Apply live synchronized physical transform to Mahmoud's actual DOM card!
      mahmoudCard.style.transform = `translate(${st.cardDx.toFixed(1)}px, ${st.cardDy.toFixed(1)}px) rotate(${st.cardRot.toFixed(2)}deg) scale(${st.cardScale.toFixed(3)})`;

      // Micro screen-shake on glass impact
      if (st.screenShake > 0.2) {
        st.screenShake *= Math.pow(0.06, dt);
        const sx = (Math.random() - 0.5) * st.screenShake;
        const sy = (Math.random() - 0.5) * st.screenShake;
        if (slideEl) slideEl.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      } else if (slideEl && slideEl.style.transform) {
        slideEl.style.transform = '';
      }

      // Draw Superman + Sparks on the full-slide 1920x1080 canvas!
      drawSupermanFull(fx, st.supX, st.supY, st.supFacing, st.phase, st.supMode, 0.72);
      stepAndDrawParticles(fx, st.sparks, 0.04);
      return;
    }

    // Normal Ground Mode (Entrance & Polite Hover on 02..08)
    st.y += (floorY - st.y) * Math.min(1, dt * 10);

    if (st.introActive) {
      st.introElapsed += dt;
      if (st.introElapsed < 0.42) {
        st.targetX = 1320;
        st.pose = 'point';
      } else if (st.introElapsed < 0.88) {
        st.targetX = 448;
        st.pose = 'point';
      } else if (st.introElapsed < 1.38) {
        st.targetX = 884;
        st.pose = 'bow';
      } else if (st.introElapsed < 1.95) {
        st.pose = 'celebrate';
        st.gloves = false;
      } else {
        st.introActive = false;
        st.pose = 'idle';
        st.gloves = false;
      }
    }

    const dx = st.targetX - st.x;
    const isMoving = Math.abs(dx) > 10;
    if (isMoving) {
      st.x += dx * Math.min(1, dt * 8.5);
      st.facing = dx > 0 ? 1 : -1;
      st.phase += dt * 15;
    } else {
      st.phase += dt * 4.5;
    }

    drawArticulatedStickman(ctx, {
      x: st.x,
      y: st.y,
      scale: 0.55,
      facing: st.facing,
      pose: isMoving ? 'run' : st.pose,
      phase: st.phase,
      ink: '#0E1C36',
      accent: '#1D5BFF',
      headFill: '#FFFFFF',
      emotion: st.emotion,
      gloves: st.gloves,
    });

    stepAndDrawParticles(ctx, st.sparks, 0.16);
  };
  loop();

  return { onEnter: triggerEntrance };
}
