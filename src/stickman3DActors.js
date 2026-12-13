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
      if (getActiveSlideIndex() !== 2) return;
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
      if (getActiveSlideIndex() !== 11) return;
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
      if (getActiveSlideIndex() !== 15) return;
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
