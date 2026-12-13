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
   SLIDE 2 (idx 1): PRESENTED BY — ARTICULATED STICKMAN ENTRANCE & HOVER GUIDE
   Runs cleanly across the lower runway revealing the 8 student cards in order
   (01..08), bows politely to Dr. Esraa, and smoothly sprints to point at any
   student's card when hovered!
   ============================================================================ */
export function initTeamRosterStickman(getActiveSlideIndex) {
  const canvas = document.getElementById('team-stick-canvas');
  const cards = Array.from(document.querySelectorAll('.team-row-card'));
  if (!canvas || !cards.length) return { onEnter: () => {} };

  // Sort cards cleanly by logical order 01..08 (data-team-idx 0..7)
  const orderedCards = [...cards].sort(
    (a, b) => parseInt(a.dataset.teamIdx, 10) - parseInt(b.dataset.teamIdx, 10)
  );

  canvas.width = 1768;
  canvas.height = 164;
  const ctx = canvas.getContext('2d');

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
    heroMode: false,
    heroTime: 0,
    sonicRings: [],
    sparks: [],
  };

  function drawSupermanStickman(c, x, y, facing, phase, scale = 0.60) {
    c.save();
    c.translate(x, y);
    c.scale(facing * scale, scale);
    c.rotate(-0.14 + Math.sin(phase * 1.4) * 0.05);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Flowing crimson Superman cape billowing dynamically behind shoulders
    const wave1 = Math.sin(phase * 3.8) * 14;
    const wave2 = Math.cos(phase * 3.2) * 18;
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

    // Subtle golden cape trim highlight
    c.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(12, -8);
    c.bezierCurveTo(-40, -28 + wave1 * 0.4, -100, -38 + wave2 * 0.9, -156, -18 + wave1);
    c.stroke();

    // Back leg trailing horizontally in sleek flying silhouette
    c.strokeStyle = '#3B5275';
    c.lineWidth = 8.5;
    c.beginPath();
    c.moveTo(-48, 4);
    c.lineTo(-96, 16 + Math.sin(phase * 2) * 4);
    c.lineTo(-140, 12);
    c.stroke();

    // Back arm tucked heroically at hip
    c.beginPath();
    c.moveTo(12, -4);
    c.lineTo(-18, 18);
    c.lineTo(-42, 14);
    c.stroke();

    // Main horizontal torso + front outstretched flying leg + front fist thrust forward
    c.strokeStyle = '#0E1C36';
    c.lineWidth = 9.5;
    c.beginPath();
    c.moveTo(-48, 4);
    c.quadraticCurveTo(-18, -6, 16, -6); // muscular arch
    c.moveTo(-48, 4);
    c.lineTo(-98, 2);
    c.lineTo(-146, -2 + Math.cos(phase * 2) * 4); // front leg straight back
    c.moveTo(16, -6);
    c.lineTo(64, -14);
    c.lineTo(110, -18); // iconic outstretched Superman punch arm!
    c.stroke();

    // Iconic Blue/Red/Gold chest emblem diamond
    c.fillStyle = '#1D5BFF';
    c.strokeStyle = '#FACC15';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-10, -14);
    c.lineTo(6, -14);
    c.lineTo(12, -4);
    c.lineTo(-2, 8);
    c.lineTo(-16, -4);
    c.closePath();
    c.fill();
    c.stroke();

    // Glowing gold/crimson power fist forward
    c.fillStyle = '#DC2626';
    c.strokeStyle = '#FACC15';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(112, -18, 11.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Head looking heroically forward with determined grin + flying hair curl
    c.fillStyle = '#FFFFFF';
    c.strokeStyle = '#0E1C36';
    c.lineWidth = 6.5;
    c.beginPath();
    c.arc(38, -22, 22, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Classic Superman forehead curl!
    c.strokeStyle = '#0E1C36';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(54, -36, 7, 0.2 * Math.PI, 1.35 * Math.PI);
    c.stroke();

    // Confident eyes + bold hero smile
    c.fillStyle = '#0E1C36';
    c.beginPath();
    c.arc(43, -24, 2.8, 0, Math.PI * 2);
    c.arc(52, -24, 2.8, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(47, -17, 6.5, 0.12 * Math.PI, 0.85 * Math.PI);
    c.stroke();

    c.restore();
  }

  const triggerEntrance = () => {
    st.introActive = true;
    st.heroMode = false;
    st.introElapsed = 0;
    st.x = 1660;
    st.targetX = 1280;
    st.y = 136;
    st.facing = -1;
    st.pose = 'run';
    st.gloves = true;
    orderedCards.forEach((c) => c.classList.remove('hero-active'));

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

  // Interactive hover: Mahmoud (idx 0) triggers full Superman Flight Mode; 02..08 get polite pointer!
  orderedCards.forEach((card) => {
    const idx = parseInt(card.dataset.teamIdx, 10);
    card.addEventListener('mouseenter', () => {
      st.introActive = false;
      if (idx === 0) {
        st.heroMode = true;
        st.heroTime = 0;
        card.classList.add('hero-active');
        soundFX.play('lock', 0.95);
        st.sonicRings.push({ x: st.x, y: 74, rx: 10, ry: 22, life: 1.0 });
        spawnParticles(st.sparks, st.x, 76, 20, '#FACC15', 5.4, 1.4);
        spawnParticles(st.sparks, st.x, 76, 14, '#DC2626', 4.6, 1.2);
        spawnParticles(st.sparks, st.x, 76, 14, '#1D5BFF', 5.0, 1.6);
      } else {
        st.heroMode = false;
        orderedCards[0]?.classList.remove('hero-active');
        const isRightCol = idx < 4;
        st.targetX = isRightCol ? 1320 : 448;
        st.pose = 'point';
        st.emotion = 'happy';
        st.gloves = true;
        soundFX.play('tick', 0.7);
        spawnParticles(st.sparks, st.targetX, 78, 6, idx < 4 ? '#1D5BFF' : '#14804A', 2.8, 1.5);
      }
    });
    card.addEventListener('mouseleave', () => {
      if (idx === 0) {
        st.heroMode = false;
        card.classList.remove('hero-active');
        st.targetX = 1320;
        st.pose = 'celebrate';
        setTimeout(() => {
          if (!st.heroMode && !st.introActive) {
            st.targetX = 884;
            st.pose = 'idle';
            st.gloves = false;
          }
        }, 420);
      } else if (!st.introActive && !st.heroMode) {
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

    // Subtle thin drafting runway baseline
    const floorY = 136;
    ctx.strokeStyle = st.heroMode ? 'rgba(29, 91, 255, 0.28)' : 'rgba(20, 27, 41, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, floorY + 2);
    ctx.lineTo(1728, floorY + 2);
    ctx.stroke();

    if (st.heroMode) {
      // SUPERMAN FLIGHT CHOREOGRAPHY!
      st.heroTime += dt;
      st.phase += dt * 7.5;

      // Sweeps heroically across the runway in a smooth figure-8 flight path, banking at edges
      const targetFlyX = 920 + Math.sin(st.heroTime * 2.25) * 610;
      const vx = targetFlyX - st.x;
      st.x += vx * Math.min(1, dt * 6.5);
      if (Math.abs(vx) > 6) st.facing = vx > 0 ? 1 : -1;
      st.y += (74 + Math.sin(st.heroTime * 4.6) * 14 - st.y) * Math.min(1, dt * 8);

      // Periodic sonic boom rings & heroic golden/cobalt/crimson contrail sparks
      if (Math.floor(st.heroTime * 3.4) !== Math.floor((st.heroTime - dt) * 3.4)) {
        st.sonicRings.push({ x: st.x - st.facing * 26, y: st.y, rx: 8, ry: 20, life: 1.0 });
      }
      if (Math.random() < 0.72) {
        const col = Math.random() < 0.45 ? '#FACC15' : Math.random() < 0.75 ? '#1D5BFF' : '#DC2626';
        st.sparks.push({
          x: st.x - st.facing * 72 + (Math.random() - 0.5) * 14,
          y: st.y + (Math.random() - 0.5) * 18,
          vx: -st.facing * (4.2 + Math.random() * 4.0),
          vy: (Math.random() - 0.5) * 1.4,
          r: 2.2 + Math.random() * 2.6,
          life: 0.9,
          decay: 0.042,
          color: col,
        });
      }

      // Crisp horizontal air-rush speed lines trailing behind Superman
      ctx.strokeStyle = 'rgba(29, 91, 255, 0.34)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        const lx = st.x - st.facing * (95 + i * 32 + ((st.heroTime * 260 + i * 47) % 120));
        const ly = st.y - 24 + i * 16;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - st.facing * (46 + (i % 2) * 28), ly);
        ctx.stroke();
      }

      // Ground shadow tracking Superman's flight horizontally
      ctx.fillStyle = 'rgba(14, 28, 54, 0.12)';
      ctx.beginPath();
      ctx.ellipse(st.x, floorY + 2, 46, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sonic boom shockwave rings
      for (let i = st.sonicRings.length - 1; i >= 0; i--) {
        const r = st.sonicRings[i];
        r.rx += dt * 36;
        r.ry += dt * 68;
        r.life -= dt * 1.65;
        if (r.life <= 0) { st.sonicRings.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(29, 91, 255, ${r.life * 0.55})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawSupermanStickman(ctx, st.x, st.y, st.facing, st.phase, 0.62);
      stepAndDrawParticles(ctx, st.sparks, 0.02);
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
