/**
 * ============================================================================
 * 17 UNIQUE 60 FPS ARTICULATED STICKMAN SLIDE TRANSITIONS + BONUS FINALE
 * Clean Vite ES Module | Zero AI Punctuation | Refined Studio Ink Palette
 * ============================================================================
 */

import { soundFX } from './soundEngine.js';

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t, s = 1.4) => {
  const u = clamp(t) - 1;
  return u * u * ((s + 1) * u + s) + 1;
};

function solveIK(root, target, l1, l2, bendDir = 1) {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.hypot(dx, dy);
  const maxR = (l1 + l2) * 0.992, minR = Math.abs(l1 - l2) + 0.5;
  const c = clamp(d, minR, maxR);
  const base = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + c * c - l2 * l2) / (2 * l1 * c), -1, 1);
  const ang = base + bendDir * Math.acos(cosA);
  const joint = [root[0] + l1 * Math.cos(ang), root[1] + l1 * Math.sin(ang)];
  const end = d > maxR ? [root[0] + maxR * (dx / d), root[1] + maxR * (dy / d)] : target;
  return { joint, end };
}

export function drawArticulatedStickman(ctx, opts) {
  const {
    x = 960, y = 760, scale = 1.25, facing = 1, pose = 'run', phase = 0,
    ink = '#0E1C36', accent = '#1D5BFF', headFill = '#FFFFFF',
    emotion = 'focus', gloves = false, tilt = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  const s = scale;
  const hipBob = pose === 'run' ? -Math.abs(Math.sin(phase)) * 12 * s
    : pose === 'jump' ? -24 * s
    : pose === 'push' ? -6 * s
    : Math.sin(phase * 0.8) * 3 * s;

  const hip = [0, -86 * s + hipBob];
  let lean = 0;
  if (pose === 'run') lean = 0.28 * facing;
  else if (pose === 'push') lean = 0.42 * facing;
  else if (pose === 'pull') lean = -0.34 * facing;
  else if (pose === 'kick') lean = -0.22 * facing;
  else if (pose === 'skate') lean = 0.14 * facing;
  else if (pose === 'bow') lean = 0.50 * facing;

  const sh = [hip[0] + Math.sin(lean) * 62 * s, hip[1] - Math.cos(lean) * 62 * s];
  const head = [sh[0] + Math.sin(lean * 0.7) * 30 * s, sh[1] - Math.cos(lean * 0.7) * 30 * s];

  let lf = [-18 * s, 0], rf = [18 * s, 0];
  if (pose === 'run') {
    lf = [Math.sin(phase) * 44 * s * facing, -Math.max(0, Math.cos(phase)) * 28 * s];
    rf = [Math.sin(phase + Math.PI) * 44 * s * facing, -Math.max(0, Math.cos(phase + Math.PI)) * 28 * s];
  } else if (pose === 'push') {
    lf = [-38 * s * facing, 0];
    rf = [Math.sin(phase) * 26 * s * facing - 8 * s * facing, -Math.max(0, Math.cos(phase)) * 14 * s];
  } else if (pose === 'pull') {
    lf = [34 * s * facing, 0]; rf = [-26 * s * facing, 0];
  } else if (pose === 'kick') {
    lf = [-16 * s * facing, 0]; rf = [74 * s * facing, -78 * s];
  } else if (pose === 'jump' || pose === 'slam') {
    lf = [-28 * s, -22 * s]; rf = [30 * s, -34 * s];
  } else if (pose === 'skate') {
    lf = [-28 * s, -12 * s]; rf = [28 * s, -12 * s];
  }

  let lh = [sh[0] - 28 * s * facing, sh[1] + 42 * s];
  let rh = [sh[0] + 34 * s * facing, sh[1] + 36 * s];
  if (pose === 'run') {
    lh = [sh[0] + Math.sin(phase + Math.PI) * 42 * s * facing, sh[1] + 24 * s];
    rh = [sh[0] + Math.sin(phase) * 42 * s * facing, sh[1] + 20 * s];
  } else if (pose === 'push') {
    lh = [sh[0] + 60 * s * facing, sh[1] - 4 * s]; rh = [sh[0] + 64 * s * facing, sh[1] + 10 * s];
  } else if (pose === 'pull') {
    lh = [sh[0] + 54 * s * facing, sh[1] - 18 * s]; rh = [sh[0] + 40 * s * facing, sh[1] - 8 * s];
  } else if (pose === 'lift') {
    lh = [sh[0] - 26 * s, sh[1] - 58 * s]; rh = [sh[0] + 26 * s, sh[1] - 58 * s];
  } else if (pose === 'celebrate') {
    lh = [sh[0] - 48 * s, sh[1] - 52 * s]; rh = [sh[0] + 48 * s, sh[1] - 52 * s];
  } else if (pose === 'point') {
    lh = [sh[0] - 22 * s * facing, sh[1] + 36 * s]; rh = [sh[0] + 64 * s * facing, sh[1] - 14 * s];
  } else if (pose === 'kick') {
    lh = [sh[0] - 36 * s * facing, sh[1] - 12 * s]; rh = [sh[0] + 42 * s * facing, sh[1] - 22 * s];
  } else if (pose === 'bow') {
    lh = [sh[0] - 18 * s * facing, sh[1] + 44 * s]; rh = [sh[0] + 38 * s * facing, sh[1] + 22 * s];
  }

  const L_TH = 46 * s, L_SH = 46 * s, L_AR = 36 * s;
  const kDir = facing > 0 ? -1 : 1, eDir = facing > 0 ? 1 : -1;
  const legL = solveIK(hip, lf, L_TH, L_SH, kDir);
  const legR = solveIK(hip, rf, L_TH, L_SH, kDir);
  const armL = solveIK(sh, lh, L_AR, L_AR, eDir);
  const armR = solveIK(sh, rh, L_AR, L_AR, eDir);

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  if (pose !== 'jump' && pose !== 'slam') {
    ctx.fillStyle = 'rgba(14,28,54,0.16)';
    ctx.beginPath(); ctx.ellipse(0, 6 * s, 36 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.strokeStyle = ink === '#FFFFFF' ? '#8EA3BF' : '#536A8A';
  ctx.lineWidth = 7.5 * s;
  ctx.beginPath();
  ctx.moveTo(hip[0], hip[1]); ctx.lineTo(legL.joint[0], legL.joint[1]); ctx.lineTo(legL.end[0], legL.end[1]);
  ctx.moveTo(sh[0], sh[1]); ctx.lineTo(armL.joint[0], armL.joint[1]); ctx.lineTo(armL.end[0], armL.end[1]);
  ctx.stroke();

  const sw = Math.sin(phase * 1.4) * 14 * s;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8.5 * s;
  ctx.beginPath();
  ctx.moveTo(sh[0], sh[1] + 3 * s);
  ctx.quadraticCurveTo(sh[0] - 26 * s * facing, sh[1] - 4 * s + sw, sh[0] - 54 * s * facing, sh[1] + 10 * s - sw * 0.6);
  ctx.stroke();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 8.5 * s;
  ctx.beginPath();
  ctx.moveTo(hip[0], hip[1]);
  ctx.quadraticCurveTo((hip[0] + sh[0]) * 0.5 - 6 * s * facing, (hip[1] + sh[1]) * 0.5, sh[0], sh[1]);
  ctx.moveTo(hip[0], hip[1]); ctx.lineTo(legR.joint[0], legR.joint[1]); ctx.lineTo(legR.end[0], legR.end[1]);
  ctx.moveTo(sh[0], sh[1]); ctx.lineTo(armR.joint[0], armR.joint[1]); ctx.lineTo(armR.end[0], armR.end[1]);
  ctx.stroke();

  if (gloves) {
    for (const pt of [armL.end, armR.end]) {
      ctx.fillStyle = accent; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 11.5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  const headR = 23 * s;
  ctx.fillStyle = headFill; ctx.strokeStyle = ink; ctx.lineWidth = 6.5 * s;
  ctx.beginPath(); ctx.arc(head[0], head[1], headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const ex = head[0] + 6.5 * s * facing, ey = head[1] - 2 * s;
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(ex - 4.5 * s, ey, 2.9 * s, 0, Math.PI * 2); ctx.arc(ex + 5.5 * s, ey, 2.9 * s, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = ink; ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  if (emotion === 'happy' || emotion === 'cheeky') ctx.arc(ex + 0.5 * s, ey + 6.5 * s, 6.5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (emotion === 'effort') { ctx.moveTo(ex - 5 * s, ey + 9 * s); ctx.lineTo(ex + 5 * s, ey + 7 * s); }
  else ctx.arc(ex + 0.5 * s, ey + 6 * s, 4.5 * s, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

export const TRANSITION_NAMES = [
  'push_right', 'pull_rope', 'grapple_reel', 'kick_3d_flip', 'broom_wipe',
  'slam_iris', 'blueprint_peel', 'lever_turntable', 'laser_split', 'balloon_lift',
  'rf_wave_sweep', 'skateboard_drag', 'magnify_zoom', 'double_doors',
  'scroll_unroll', 'horn_wave_blast', 'spotlight_dive',
];

export class StickmanTransitionDirector {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.busy = false;
  }

  run(fromSlide, toSlide, transitionIdx, direction = 1, onComplete = () => {}) {
    if (this.busy) return;
    this.busy = true;
    const type = TRANSITION_NAMES[((transitionIdx % TRANSITION_NAMES.length) + TRANSITION_NAMES.length) % TRANSITION_NAMES.length];
    const duration = 740;
    const t0 = performance.now();

    fromSlide.classList.remove('active');
    fromSlide.classList.add('transition-out');
    toSlide.classList.add('transition-in');

    const toNavy = toSlide.classList.contains('hero-navy');
    const ink = toNavy ? '#FFFFFF' : '#0E1C36';
    const headFill = toNavy ? '#0E1C36' : '#FFFFFF';
    const ctx = this.ctx;
    const W = 1920, H = 1080;

    const resetStyles = (el) => {
      el.style.transform = ''; el.style.opacity = '';
      el.style.clipPath = ''; el.style.transformOrigin = '';
    };

    const tick = (now) => {
      const raw = clamp((now - t0) / duration);
      const p = easeInOutCubic(raw);
      const pb = easeOutCubic(raw);
      ctx.clearRect(0, 0, W, H);

      switch (type) {
        case 'push_right': {
          const shift = -direction * p * W;
          fromSlide.style.transform = `translateX(${shift}px)`;
          toSlide.style.transform = `translateX(${shift + direction * W}px)`;
          const seamX = direction > 0 ? W - p * W : p * W;
          drawArticulatedStickman(ctx, { x: seamX + direction * 54, y: 905, scale: 1.35, facing: -direction, pose: 'push', phase: raw * 16, ink, headFill, emotion: 'effort', gloves: true });
          break;
        }
        case 'pull_rope': {
          toSlide.style.transform = `translateY(${-H + p * H}px)`;
          fromSlide.style.opacity = `${1 - p * 0.65}`;
          const barY = p * H;
          ctx.fillStyle = '#1D5BFF'; ctx.fillRect(0, barY - 10, W, 12);
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(1660, barY); ctx.lineTo(1660, Math.min(920, barY + 260)); ctx.stroke();
          drawArticulatedStickman(ctx, { x: 1620, y: Math.min(980, Math.max(360, barY + 180)), scale: 1.3, facing: 1, pose: 'pull', phase: raw * 10, ink, headFill, emotion: 'effort' });
          break;
        }
        case 'grapple_reel': {
          const slideX = direction * (1 - p) * W;
          toSlide.style.transform = `translateX(${slideX}px)`;
          fromSlide.style.transform = `scale(${1 - p * 0.08})`;
          fromSlide.style.opacity = `${1 - p}`;
          const hookX = direction > 0 ? slideX : slideX + W;
          const heroX = direction > 0 ? 190 : 1730;
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
          ctx.beginPath(); ctx.moveTo(heroX, 740); ctx.lineTo(hookX, 540); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#1D5BFF'; ctx.beginPath(); ctx.arc(hookX, 540, 14, 0, Math.PI * 2); ctx.fill();
          drawArticulatedStickman(ctx, { x: heroX, y: 890, scale: 1.32, facing: direction, pose: 'pull', phase: raw * 14, ink, headFill });
          break;
        }
        case 'kick_3d_flip': {
          fromSlide.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
          fromSlide.style.transform = `perspective(1600px) rotateY(${-direction * p * 92}deg)`;
          fromSlide.style.opacity = `${1 - clamp((raw - 0.55) / 0.45)}`;
          toSlide.style.transform = `scale(${0.92 + 0.08 * p})`;
          toSlide.style.opacity = `${pb}`;
          const kx = lerp(direction > 0 ? 1550 : 370, 960, easeOutCubic(Math.min(1, raw * 1.4)));
          drawArticulatedStickman(ctx, { x: kx, y: 780 - Math.sin(raw * Math.PI) * 140, scale: 1.38, facing: -direction, pose: 'kick', phase: raw * 10, ink, headFill, emotion: 'happy', gloves: true });
          break;
        }
        case 'broom_wipe': {
          const cutPct = p * 100;
          toSlide.style.clipPath = direction > 0 ? `inset(0 0 0 ${100 - cutPct}%)` : `inset(0 ${100 - cutPct}% 0 0)`;
          const wx = direction > 0 ? W * (1 - p) : W * p;
          ctx.fillStyle = '#1D5BFF'; ctx.fillRect(wx - 9, 0, 18, H);
          ctx.fillStyle = '#C26D2D'; ctx.fillRect(wx - 20, 480, 40, 160);
          drawArticulatedStickman(ctx, { x: wx + direction * 68, y: 780, scale: 1.32, facing: -direction, pose: 'run', phase: raw * 18, ink, headFill, emotion: 'happy' });
          break;
        }
        case 'slam_iris': {
          toSlide.style.clipPath = `circle(${p * 140}% at 50% 62%)`;
          if (raw < 0.45) {
            drawArticulatedStickman(ctx, { x: 960, y: lerp(220, 740, easeOutCubic(raw / 0.45)), scale: 1.4, facing: 1, pose: 'slam', phase: raw * 8, ink, headFill, emotion: 'effort', gloves: true });
          } else {
            ctx.strokeStyle = 'rgba(29,91,255,0.55)'; ctx.lineWidth = Math.max(2, 16 * (1 - raw));
            ctx.beginPath(); ctx.arc(960, 670, (raw - 0.45) * 1900, 0, Math.PI * 2); ctx.stroke();
            drawArticulatedStickman(ctx, { x: 960, y: 760, scale: 1.32 * (1 - (raw - 0.45) * 0.45), facing: 1, pose: 'celebrate', phase: raw * 10, ink, headFill, emotion: 'happy', gloves: true });
          }
          break;
        }
        case 'blueprint_peel': {
          const prog = p * 200;
          toSlide.style.clipPath = `polygon(100% 0, 100% ${Math.min(100, prog)}%, ${Math.max(0, 200 - prog)}% 100%, ${Math.max(0, 100 - prog)}% 0)`;
          const px = lerp(1880, 80, p), py = lerp(120, 960, p);
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(px - 180, py - 180); ctx.lineTo(px + 180, py + 180); ctx.stroke();
          drawArticulatedStickman(ctx, { x: px, y: py, scale: 1.25, facing: -1, pose: 'pull', phase: raw * 12, ink, headFill });
          break;
        }
        case 'lever_turntable': {
          const ang = p * 180;
          if (ang < 90) { fromSlide.style.transform = `perspective(1800px) rotateX(${ang}deg)`; toSlide.style.opacity = '0'; }
          else { fromSlide.style.opacity = '0'; toSlide.style.opacity = '1'; toSlide.style.transform = `perspective(1800px) rotateX(${ang - 180}deg)`; }
          ctx.save(); ctx.translate(1740, 850);
          ctx.fillStyle = '#334155'; ctx.fillRect(-35, 0, 70, 22);
          ctx.rotate(lerp(-0.7, 0.7, p));
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -140); ctx.stroke();
          ctx.fillStyle = '#C83228'; ctx.beginPath(); ctx.arc(0, -145, 18, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          drawArticulatedStickman(ctx, { x: 1650, y: 870, scale: 1.28, facing: 1, pose: 'pull', phase: raw * 8, ink, headFill, emotion: 'effort' });
          break;
        }
        case 'laser_split': {
          const gap = p * 52;
          toSlide.style.clipPath = `inset(${50 - gap}% 0 ${50 - gap}% 0)`;
          if (raw < 0.75) {
            const lx = lerp(120, 1860, easeOutCubic(raw / 0.75));
            ctx.strokeStyle = '#1D5BFF'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(180, 540); ctx.lineTo(lx, 540); ctx.stroke();
            ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(lx, 540, 10, 0, Math.PI * 2); ctx.fill();
          }
          drawArticulatedStickman(ctx, { x: 165, y: 690, scale: 1.28, facing: 1, pose: 'point', phase: raw * 10, ink, headFill });
          break;
        }
        case 'balloon_lift': {
          fromSlide.style.transform = `translateY(${-p * H}px)`;
          toSlide.style.transform = `scale(${0.94 + 0.06 * p})`;
          toSlide.style.opacity = `${pb}`;
          const by = lerp(340, -260, p);
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, by + 65); ctx.lineTo(960, by + 190); ctx.stroke();
          ctx.fillStyle = '#1D5BFF'; ctx.beginPath(); ctx.ellipse(960, by, 54, 68, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 32px "Space Grotesk", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('λ₀', 960, by + 11);
          drawArticulatedStickman(ctx, { x: 960, y: by + 295, scale: 1.22, facing: 1, pose: 'lift', phase: raw * 8, ink, headFill, emotion: 'happy' });
          break;
        }
        case 'rf_wave_sweep': {
          toSlide.style.clipPath = `circle(${p * 105}% at 8% 52%)`;
          for (let r = 0; r < 3; r++) {
            const rad = Math.max(10, p * 1950 - r * 140);
            ctx.strokeStyle = r === 0 ? '#1D5BFF' : 'rgba(29,91,255,0.45)'; ctx.lineWidth = 6 - r * 1.4;
            ctx.beginPath(); ctx.arc(160, 560, rad, -0.75, 0.75); ctx.stroke();
          }
          drawArticulatedStickman(ctx, { x: 150, y: 740, scale: 1.32, facing: 1, pose: 'point', phase: raw * 12, ink, headFill, emotion: 'happy' });
          break;
        }
        case 'skateboard_drag': {
          const sx = lerp(-240, 2120, p);
          toSlide.style.transform = `translateX(${lerp(-W, 0, p)}px)`;
          fromSlide.style.opacity = `${1 - p * 0.7}`;
          ctx.fillStyle = '#C26D2D'; ctx.fillRect(sx - 68, 916, 136, 14);
          ctx.fillStyle = '#1D5BFF'; ctx.beginPath(); ctx.arc(sx - 44, 938, 12, 0, Math.PI * 2); ctx.arc(sx + 44, 938, 12, 0, Math.PI * 2); ctx.fill();
          drawArticulatedStickman(ctx, { x: sx, y: 924, scale: 1.3, facing: 1, pose: 'skate', phase: raw * 20, ink, headFill, emotion: 'cheeky' });
          break;
        }
        case 'magnify_zoom': {
          toSlide.style.transform = `scale(${0.25 + 0.75 * p})`; toSlide.style.opacity = `${pb}`;
          fromSlide.style.transform = `scale(${1 + p * 0.35})`; fromSlide.style.opacity = `${1 - p}`;
          const gx = lerp(1360, 960, p), gy = lerp(680, 520, p);
          ctx.strokeStyle = '#C26D2D'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(gx, gy, 88 + p * 220, 0, Math.PI * 2); ctx.stroke();
          drawArticulatedStickman(ctx, { x: gx + 125, y: gy + 165, scale: 1.25, facing: -1, pose: 'point', phase: raw * 8, ink, headFill });
          break;
        }
        case 'double_doors': {
          const half = 50 - p * 50;
          toSlide.style.clipPath = `inset(0 ${half}% 0 ${half}%)`;
          const leftDoorX = W * (0.5 - p * 0.5), rightDoorX = W * (0.5 + p * 0.5);
          ctx.fillStyle = '#1D5BFF'; ctx.fillRect(leftDoorX - 7, 0, 7, H); ctx.fillRect(rightDoorX, 0, 7, H);
          drawArticulatedStickman(ctx, { x: leftDoorX - 58, y: 820, scale: 1.28, facing: -1, pose: 'push', phase: raw * 14, ink, headFill, emotion: 'effort' });
          break;
        }
        case 'scroll_unroll': {
          const edgeX = p * W;
          toSlide.style.clipPath = `inset(0 ${100 - p * 100}% 0 0)`;
          const grad = ctx.createLinearGradient(edgeX - 24, 0, edgeX + 24, 0);
          grad.addColorStop(0, '#94A3B8'); grad.addColorStop(0.5, '#FFFFFF'); grad.addColorStop(1, '#64748B');
          ctx.fillStyle = grad; ctx.fillRect(edgeX - 20, 40, 40, H - 80);
          drawArticulatedStickman(ctx, { x: edgeX + 74, y: 880, scale: 1.32, facing: 1, pose: 'run', phase: raw * 18, ink, headFill, emotion: 'happy' });
          break;
        }
        case 'horn_wave_blast': {
          const cone = p * 145;
          toSlide.style.clipPath = `polygon(0% 50%, ${cone}% ${50 - cone}%, ${cone}% ${50 + cone}%)`;
          ctx.fillStyle = '#C26D2D'; ctx.beginPath(); ctx.moveTo(155, 515); ctx.lineTo(255, 455); ctx.lineTo(255, 625); ctx.lineTo(155, 565); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#14804A'; ctx.lineWidth = 6;
          for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(240, 540, Math.max(10, p * 1700 - i * 160), -0.45, 0.45); ctx.stroke(); }
          drawArticulatedStickman(ctx, { x: 110, y: 690, scale: 1.28, facing: 1, pose: 'pull', phase: raw * 10, ink, headFill, emotion: 'happy' });
          break;
        }
        case 'spotlight_dive':
        default: {
          toSlide.style.clipPath = `circle(${p * 135}% at 50% 20%)`;
          const grad = ctx.createLinearGradient(960, 0, 960, 920);
          grad.addColorStop(0, `rgba(194,109,45,${0.32 * (1 - raw * 0.6)})`);
          grad.addColorStop(1, 'rgba(194,109,45,0)');
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.moveTo(860, 0); ctx.lineTo(1060, 0); ctx.lineTo(1480, 1080); ctx.lineTo(440, 1080); ctx.closePath(); ctx.fill();
          drawArticulatedStickman(ctx, { x: 960, y: lerp(180, 860, easeOutBack(p)), scale: 1.38, facing: 1, pose: raw < 0.6 ? 'jump' : 'celebrate', phase: raw * 12, ink, headFill, emotion: 'happy', gloves: true });
          break;
        }
      }

      if (raw < 1) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, W, H);
        resetStyles(fromSlide); resetStyles(toSlide);
        fromSlide.classList.remove('transition-out');
        toSlide.classList.remove('transition-in');
        toSlide.classList.add('active');
        this.busy = false;
        onComplete();
      }
    };
    requestAnimationFrame(tick);
  }
}

export function initBonusFinale(getActiveSlideIndex) {
  const canvas = document.getElementById('bonus-canvas');
  const btnYes = document.getElementById('btn-bonus-yes');
  const btnNo = document.getElementById('btn-bonus-no');
  const bubble = document.getElementById('bonus-bubble');
  const subTitle = document.getElementById('bonus-sub');
  const resetBtn = document.getElementById('btn-bonus-reset');
  if (!canvas || !btnYes || !btnNo) return;

  canvas.width = 1768;
  canvas.height = 860;
  const ctx = canvas.getContext('2d');

  let noClicks = 0, celebrating = false, animPhase = 0;
  const stickState = { x: 884, targetX: 884, pose: 'idle', facing: 1, emotion: 'happy', gloves: true };
  let confetti = [], puffs = [];

  const showBubble = (text, xPct, yPct) => {
    bubble.textContent = text;
    bubble.style.left = `${xPct}%`;
    bubble.style.top = `${yPct}%`;
    bubble.classList.add('show');
    clearTimeout(bubble._timer);
    bubble._timer = setTimeout(() => bubble.classList.remove('show'), 2500);
  };

  const spawnPuff = (x, y, color, count = 16) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 3 + Math.random() * 6.5;
      puffs.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 2, r: 5 + Math.random() * 7, life: 1, color });
    }
  };

  const spawnConfetti = () => {
    const colors = ['#1D5BFF', '#C26D2D', '#14804A', '#0E1C36', '#E5B55C'];
    for (let i = 0; i < 130; i++) {
      confetti.push({
        x: Math.random() * canvas.width, y: -20 - Math.random() * 240,
        vx: (Math.random() - 0.5) * 4.5, vy: 3.5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.18,
        w: 9 + Math.random() * 8, h: 6 + Math.random() * 5, color: colors[i % colors.length],
      });
    }
  };

  btnNo.addEventListener('click', () => {
    if (celebrating) return;
    soundFX.play('pop');
    noClicks++;
    if (noClicks === 1) {
      btnNo.style.left = '18%'; btnNo.style.top = '68%';
      btnNo.style.transform = 'translate(-50%, -50%) rotate(-5deg)';
      stickState.targetX = 320; stickState.pose = 'run'; stickState.emotion = 'cheeky';
      spawnPuff(1060, 420, '#C83228', 14);
      showBubble('جربي تاني يا دكتورة', 12, 54);
      setTimeout(() => { if (!celebrating) stickState.pose = 'point'; }, 550);
    } else if (noClicks === 2) {
      btnNo.style.left = '82%'; btnNo.style.top = '70%';
      btnNo.style.transform = 'translate(-50%, -50%) scale(0.84) rotate(7deg)';
      stickState.targetX = 1440; stickState.pose = 'run'; stickState.emotion = 'effort';
      spawnPuff(320, 580, '#C26D2D', 16);
      showBubble('بلاش يا دكتورة ده إحنا تعبنا في الشرح', 60, 54);
      setTimeout(() => { if (!celebrating) stickState.pose = 'push'; }, 550);
    } else {
      stickState.targetX = 1360; stickState.pose = 'kick'; stickState.emotion = 'happy';
      spawnPuff(1450, 620, '#14804A', 26);
      btnNo.style.left = '122%'; btnNo.style.top = '12%';
      btnNo.style.transform = 'translate(-50%, -50%) scale(0.15) rotate(540deg)';
      btnNo.style.opacity = '0'; btnNo.style.pointerEvents = 'none';
      showBubble('خلاص اختفى ومفضلش غير آه', 40, 63);
      setTimeout(() => { btnYes.classList.add('centered'); stickState.targetX = 884; stickState.pose = 'celebrate'; }, 420);
    }
  });

  btnYes.addEventListener('click', () => {
    soundFX.play('lock');
    celebrating = true;
    btnNo.style.opacity = '0'; btnNo.style.pointerEvents = 'none';
    btnYes.classList.add('centered');
    btnYes.textContent = 'شكراً جداً يا دكتورة إسراء';
    subTitle.textContent = 'Questions & Discussion  |  C. A. Balanis, Chapters 13 & 14';
    stickState.targetX = 884; stickState.pose = 'bow'; stickState.emotion = 'happy';
    spawnConfetti();
    showBubble('جاهزين لأي سؤال يا دكتورة', 41, 63);
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      soundFX.play('click');
      noClicks = 0; celebrating = false; confetti = [];
      btnNo.style.left = '50%'; btnNo.style.top = '47%';
      btnNo.style.transform = 'translate(22%, -50%)';
      btnNo.style.opacity = '1'; btnNo.style.pointerEvents = 'auto';
      btnYes.classList.remove('centered'); btnYes.textContent = 'آه';
      subTitle.textContent = 'Microstrip & Horn Antennas  |  Problems 14.38, 14.14, and 13.27 (10 GHz)';
      stickState.targetX = 884; stickState.pose = 'idle';
      bubble.classList.remove('show');
    });
  }

  function loop() {
    requestAnimationFrame(loop);
    if (getActiveSlideIndex() !== 17) return;
    animPhase += 0.13;
    const dx = stickState.targetX - stickState.x;
    if (Math.abs(dx) > 4) { stickState.x += dx * 0.12; stickState.facing = dx > 0 ? 1 : -1; }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#D7D0C2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(160, 792); ctx.lineTo(1608, 792); ctx.stroke();

    for (let i = puffs.length - 1; i >= 0; i--) {
      const pt = puffs[i]; pt.x += pt.vx; pt.y += pt.vy; pt.life -= 0.03;
      if (pt.life <= 0) { puffs.splice(i, 1); continue; }
      ctx.globalAlpha = pt.life; ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i]; c.x += c.vx; c.y += c.vy; c.rot += c.vrot;
      if (c.y > canvas.height + 30) {
        if (celebrating) { c.y = -20; c.x = Math.random() * canvas.width; }
        else { confetti.splice(i, 1); continue; }
      }
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); ctx.restore();
    }

    drawArticulatedStickman(ctx, {
      x: stickState.x, y: 790, scale: 1.06, facing: stickState.facing,
      pose: Math.abs(dx) > 16 ? 'run' : stickState.pose, phase: animPhase,
      ink: '#0E1C36', accent: '#1D5BFF', headFill: '#FFFFFF',
      emotion: stickState.emotion, gloves: stickState.gloves,
    });
  }
  loop();
}
