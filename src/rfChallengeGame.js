/**
 * ============================================================================
 * 10 GHz RF LAB CHALLENGE (3-ROUND INTERACTIVE ENGINEERING MINI-GAME)
 * Built directly on C. A. Balanis exact equations for Problems 14.38, 14.14, 13.27
 * Clean dark-instrument canvas + articulated Stickman + quiet acoustic Foley SFX
 * ============================================================================
 */
import { drawArticulatedStickman } from './stickmanTransitions.js';
import { soundFX } from './soundEngine.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const ROUNDS = [
  {
    id: 0,
    tag: 'Round 1 / 3  |  Problem 14.38',
    title: 'Probe Reactance Tuner',
    goal: 'Adjust substrate height h and pin diameter d to lower inductive reactance below +j30.0 Ω.',
  },
  {
    id: 1,
    tag: 'Round 2 / 3  |  Problem 14.14',
    title: 'Zero-Reflection Inset Sniper',
    goal: 'Carve inset depth y₀ into the copper patch until return loss reaches S₁₁ ≤ −25 dB (VSWR ≤ 1.12).',
  },
  {
    id: 2,
    tag: 'Round 3 / 3  |  Problem 13.27',
    title: '20 dB Satellite Beam Lock',
    goal: 'Tune conical horn slanted length l to eliminate rim phase error and lock 20 dB gain onto the satellite.',
  },
];

export function initRFChallengeGame(getActiveSlideIndex, goToSlide) {
  const canvas = document.getElementById('rf-game-canvas');
  if (!canvas) return;

  canvas.width = 1280;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  const elTag = document.getElementById('rfg-tag');
  const elGoal = document.getElementById('rfg-goal');
  const elScore = document.getElementById('rfg-score');
  const elStatus = document.getElementById('rfg-status');
  const elControls = document.getElementById('rfg-controls');
  const btnNext = document.getElementById('rfg-next');
  const btnReset = document.getElementById('rfg-reset');
  const roundTabs = document.querySelectorAll('[data-rfg-round]');

  const lam0 = 3.0, er = 2.2, eta0 = 120 * Math.PI;
  const kDie = (2 * Math.PI * Math.sqrt(er)) / lam0;
  const L_patch = 0.9068, R0_patch = 152.44, Zc_patch = 68.27;
  const dm_horn = 13.217;

  const state = {
    round: 0,
    solved: [false, false, false],
    holdLock: 0,
    t: 0,
    stickPhase: 0,
    sparks: [],
    // Round 1 values
    r1h: 0.275,
    r1d: 0.055,
    // Round 2 value
    r2y0: 0.0,
    r2CarveTimer: 0,
    // Round 3 value
    r3l: 10.5,
  };

  function spawnSparks(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      state.sparks.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 1.5,
        r: 2.5 + Math.random() * 2.8, life: 1.0, color,
      });
    }
  }

  function calcRound1() {
    const xf = -((eta0 * state.r1h) / lam0) * (Math.log((kDie * state.r1d) / 4) + 0.5772);
    return { xf, pass: xf <= 30.0 };
  }

  function calcRound2() {
    const rin = R0_patch * Math.pow(Math.cos((Math.PI * state.r2y0) / L_patch), 2);
    const gamma = Math.abs((rin - Zc_patch) / (rin + Zc_patch));
    const vswr = (1 + gamma) / Math.max(0.001, 1 - gamma);
    const s11 = 20 * Math.log10(Math.max(0.001, gamma));
    const refPct = gamma * gamma * 100;
    return { rin, gamma, vswr, s11, refPct, pass: s11 <= -25.0 };
  }

  function calcRound3() {
    const sVal = (dm_horn * dm_horn) / (8 * state.r3l * lam0);
    // Relative boresight efficiency peaks near optimum s = 0.375 λ (l = 19.41 cm)
    const err = Math.abs(sVal - 0.375) / 0.375;
    const gainDb = clamp(20.0 - err * err * 9.5, 11.2, 20.0);
    const pass = state.r3l >= 18.2 && state.r3l <= 20.6;
    return { sVal, gainDb, pass };
  }

  function updateScoreUI() {
    const count = state.solved.filter(Boolean).length;
    if (elScore) elScore.textContent = `${count} / 3 Verified`;
    roundTabs.forEach((tab, idx) => {
      tab.classList.toggle('active-tab', idx === state.round);
      const base = idx === 0 ? '1. Probe (14.38)' : idx === 1 ? '2. Inset (14.14)' : '3. Horn (13.27)';
      tab.textContent = state.solved[idx] ? `${base} ✓` : base;
    });

    if (btnNext) {
      if (count === 3) {
        btnNext.textContent = 'Continue to Closing →';
        btnNext.className = 'btn btn-emerald';
      } else if (state.round < 2) {
        btnNext.textContent = state.solved[state.round] ? 'Next Challenge →' : 'Skip Round →';
        btnNext.className = state.solved[state.round] ? 'btn btn-emerald' : 'btn btn-primary';
      } else {
        btnNext.textContent = 'Proceed to Closing →';
        btnNext.className = 'btn btn-primary';
      }
    }
  }

  function buildControlsForRound() {
    if (!elControls) return;
    const meta = ROUNDS[state.round];
    if (elTag) elTag.textContent = meta.tag;
    if (elGoal) elGoal.textContent = meta.goal;
    state.holdLock = 0;

    if (state.round === 0) {
      elControls.innerHTML = `
        <div class="control-row" style="margin:0; flex:1;">
          <label style="min-width:128px;">Substrate h:</label>
          <input id="rfg-r1-h" class="slider" type="range" min="0.08" max="0.30" step="0.0025" value="${state.r1h}" />
          <span id="rfg-r1-hv" style="min-width:96px; text-align:right; font-weight:700; color:#F0C475;">${state.r1h.toFixed(4)} cm</span>
        </div>
        <div class="control-row" style="margin:0; flex:1;">
          <label style="min-width:132px;">Pin Diameter d:</label>
          <input id="rfg-r1-d" class="slider" type="range" min="0.04" max="0.22" step="0.005" value="${state.r1d}" />
          <span id="rfg-r1-dv" style="min-width:96px; text-align:right; font-weight:700; color:#93C5FD;">${state.r1d.toFixed(3)} cm</span>
        </div>
      `;
      const slH = document.getElementById('rfg-r1-h');
      const slD = document.getElementById('rfg-r1-d');
      slH.addEventListener('input', () => {
        state.r1h = parseFloat(slH.value);
        document.getElementById('rfg-r1-hv').textContent = `${state.r1h.toFixed(4)} cm`;
        soundFX.play('tick');
      });
      slD.addEventListener('input', () => {
        state.r1d = parseFloat(slD.value);
        document.getElementById('rfg-r1-dv').textContent = `${state.r1d.toFixed(3)} cm`;
        soundFX.play('tick');
      });
    } else if (state.round === 1) {
      elControls.innerHTML = `
        <div class="control-row" style="margin:0; flex:1;">
          <label style="min-width:155px;">Carve Inset y₀:</label>
          <input id="rfg-r2-y0" class="slider" type="range" min="0" max="0.42" step="0.001" value="${state.r2y0}" />
          <span id="rfg-r2-yv" style="min-width:110px; text-align:right; font-weight:700; color:#F0C475;">${state.r2y0.toFixed(4)} cm</span>
        </div>
      `;
      const slY = document.getElementById('rfg-r2-y0');
      slY.addEventListener('input', () => {
        state.r2y0 = parseFloat(slY.value);
        state.r2CarveTimer = 0.7;
        document.getElementById('rfg-r2-yv').textContent = `${state.r2y0.toFixed(4)} cm`;
        const cx = 560 + (state.r2y0 / 0.42) * 145;
        spawnSparks(cx, 232, '#F5B95B', 5);
        soundFX.play('tick');
      });
    } else {
      elControls.innerHTML = `
        <div class="control-row" style="margin:0; flex:1;">
          <label style="min-width:160px;">Slanted Length l:</label>
          <input id="rfg-r3-l" class="slider" type="range" min="9.5" max="29.5" step="0.05" value="${state.r3l}" />
          <span id="rfg-r3-lv" style="min-width:110px; text-align:right; font-weight:700; color:#F0C475;">${state.r3l.toFixed(2)} cm</span>
        </div>
      `;
      const slL = document.getElementById('rfg-r3-l');
      slL.addEventListener('input', () => {
        state.r3l = parseFloat(slL.value);
        document.getElementById('rfg-r3-lv').textContent = `${state.r3l.toFixed(2)} cm`;
        soundFX.play('tick');
      });
    }
    updateScoreUI();
  }

  function setRound(idx) {
    state.round = clamp(idx, 0, 2);
    buildControlsForRound();
  }

  roundTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      soundFX.play('click');
      setRound(parseInt(tab.dataset.rfgRound, 10));
    });
  });

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      soundFX.play('click');
      const count = state.solved.filter(Boolean).length;
      if (count === 3 || state.round === 2) {
        goToSlide(18); // Proceed smoothly to Slide 19 Bonus Finale
      } else {
        setRound(state.round + 1);
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      soundFX.play('click');
      state.solved = [false, false, false];
      state.r1h = 0.275; state.r1d = 0.055;
      state.r2y0 = 0.0; state.r3l = 10.5;
      setRound(0);
    });
  }

  /* --------------------------------------------------------------------------
     DRAWING ROUTINES FOR EACH OF THE 3 PHYSICAL LAB ROUNDS
     -------------------------------------------------------------------------- */
  function drawRound1(r1) {
    const subH = 60 + ((state.r1h - 0.08) / 0.22) * 120;
    const pinW = 10 + ((state.r1d - 0.04) / 0.18) * 34;
    const gndY = 355;
    const subTop = gndY - subH;
    const cx = 560;

    // Ground plane + bottom SMA jack
    ctx.fillStyle = '#CE7B3B';
    ctx.fillRect(cx - 210, gndY, 420, 14);
    ctx.fillStyle = '#D9A744';
    ctx.fillRect(cx - 34, gndY + 14, 68, 12);
    ctx.fillRect(cx - 16, gndY + 26, 32, 34);

    // Ceramic RT/duroid 5880 substrate cutaway
    ctx.fillStyle = 'rgba(213, 217, 223, 0.22)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 210, subTop, 420, subH);
    ctx.strokeRect(cx - 210, subTop, 420, subH);

    // Top copper patch + silver solder fillet
    ctx.fillStyle = '#CE7B3B';
    ctx.fillRect(cx - 145, subTop - 12, 290, 12);
    ctx.fillStyle = '#DCE2EA';
    ctx.beginPath();
    ctx.moveTo(cx - pinW * 0.7, subTop - 12);
    ctx.lineTo(cx, subTop - 24);
    ctx.lineTo(cx + pinW * 0.7, subTop - 12);
    ctx.closePath();
    ctx.fill();

    // Gold coaxial pin
    ctx.fillStyle = '#E5B55C';
    ctx.fillRect(cx - pinW / 2, subTop - 12, pinW, subH + 56);

    // Magnetic flux rings responding to X_f intensity
    const fluxCol = r1.pass ? '#4ADE80' : r1.xf > 50 ? '#F87171' : '#F0C475';
    const ringCount = r1.pass ? 2 : 4;
    ctx.strokeStyle = fluxCol;
    for (let i = 0; i < ringCount; i++) {
      const rx = 42 + i * 32 + Math.sin(state.t * 3 + i) * 4;
      ctx.lineWidth = 2.6 - i * 0.4;
      ctx.globalAlpha = 0.85 - i * 0.16;
      ctx.beginPath();
      ctx.ellipse(cx, subTop + subH * 0.5, rx, rx * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Right-hand reactance gauge bar
    const gx = 920, gy = 76, gw = 290, gh = 295;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = r1.pass ? '#4ADE80' : 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 14); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#94A3B8'; ctx.font = '700 14px "Space Grotesk", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('PROBE REACTANCE X_f', gx + 22, gy + 34);
    ctx.fillStyle = r1.pass ? '#4ADE80' : '#FCA5A5';
    ctx.font = '700 44px "Space Grotesk", sans-serif';
    ctx.fillText(`+j${r1.xf.toFixed(1)} Ω`, gx + 22, gy + 92);

    ctx.fillStyle = '#CBD5E1'; ctx.font = '600 15px "Space Grotesk", sans-serif';
    ctx.fillText('Target: ≤ +j30.0 Ω', gx + 22, gy + 132);

    // Bar gauge
    const barW = gw - 44;
    ctx.fillStyle = '#1E293B'; ctx.fillRect(gx + 22, gy + 158, barW, 24);
    const fillFrac = clamp(r1.xf / 100, 0.04, 1);
    ctx.fillStyle = fluxCol; ctx.fillRect(gx + 22, gy + 158, barW * fillFrac, 24);
    // Target threshold line at 30 Ω
    const thX = gx + 22 + barW * 0.30;
    ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(thX, gy + 150); ctx.lineTo(thX, gy + 190); ctx.stroke();

    ctx.fillStyle = r1.pass ? '#4ADE80' : '#94A3B8';
    ctx.font = '700 16px "Space Grotesk", sans-serif';
    ctx.fillText(r1.pass ? 'TARGET LOCKED ✓' : 'Lower h or widen d', gx + 22, gy + 234);

    // Stickman operating jack on left bench
    const jackH = 28 + ((state.r1h - 0.08) / 0.22) * 72;
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(275, gndY + 12); ctx.lineTo(315, gndY + 12 - jackH);
    ctx.moveTo(315, gndY + 12); ctx.lineTo(275, gndY + 12 - jackH);
    ctx.stroke();
    ctx.fillStyle = '#E2984B'; ctx.fillRect(268, gndY + 6 - jackH, 54, 7);

    drawArticulatedStickman(ctx, {
      x: 205, y: gndY + 12, scale: 0.92, facing: 1,
      pose: r1.pass ? 'celebrate' : 'push', phase: state.stickPhase,
      ink: '#F8FAFC', accent: r1.pass ? '#4ADE80' : '#60A5FA', headFill: '#101827',
      emotion: r1.pass ? 'happy' : 'effort', gloves: true,
    });

    if (elStatus) {
      elStatus.innerHTML = `X_f = <strong style="color:${fluxCol}">+j${r1.xf.toFixed(2)} Ω</strong> &nbsp;|&nbsp; Goal: <strong>≤ +j30.0 Ω</strong>`;
    }
  }

  function drawRound2(r2) {
    const pcbX = 320, pcbY = 86, pcbW = 520, pcbH = 290;
    // Matte ceramic RT/duroid 5880 PCB top-down
    ctx.fillStyle = '#D5D9DF';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(pcbX, pcbY, pcbW, pcbH, 10); ctx.fill(); ctx.stroke();

    // Edge-Launch Gold SMA on left edge
    ctx.fillStyle = '#D9A744';
    ctx.fillRect(pcbX - 56, 206, 62, 50);
    ctx.fillRect(pcbX - 96, 217, 40, 28);
    ctx.fillStyle = '#DCE2EA';
    ctx.beginPath(); ctx.arc(pcbX + 14, 231, 9, 0, Math.PI * 2); ctx.fill();

    // Copper patch with live carved inset!
    const px = 560, py = 128, pw = 240, ph = 206;
    const insetPx = clamp(state.r2y0 / 0.42, 0, 0.96) * 145;
    ctx.fillStyle = '#CE7B3B';
    ctx.fillRect(px, py, pw, ph);
    // Carved PTFE notch reveals off-white dielectric!
    if (insetPx > 2) {
      ctx.fillStyle = '#D5D9DF';
      ctx.fillRect(px - 2, 231 - 36, insetPx + 2, 72);
    }
    // Microstrip feed strip extending from SMA into inset
    ctx.fillStyle = '#CE7B3B';
    ctx.fillRect(pcbX + 8, 231 - 14, (px - (pcbX + 8)) + insetPx + 4, 28);

    // Animated Forward Wave (blue -> green when matched) & Red Reflected Wave!
    const tipX = px + insetPx;
    ctx.strokeStyle = r2.pass ? '#16A34A' : '#1D5BFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = pcbX + 18; x <= tipX; x += 5) {
      const y = 231 + Math.sin((x * 0.065) - state.t * 6.5) * 18;
      if (x === pcbX + 18) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (r2.gamma > 0.025) {
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 4;
      ctx.globalAlpha = clamp(r2.gamma * 2.2, 0.25, 0.95);
      ctx.beginPath();
      for (let x = pcbX + 18; x <= tipX; x += 5) {
        const y = 231 + Math.sin((x * 0.065) + state.t * 7.2) * (r2.gamma * 46);
        if (x === pcbX + 18) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Right-hand Return Loss S11 Panel
    const gx = 900, gy = 76, gw = 318, gh = 305;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = r2.pass ? '#4ADE80' : 'rgba(148,163,184,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 14); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#94A3B8'; ctx.font = '700 14px "Space Grotesk", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('RETURN LOSS S₁₁ & VSWR', gx + 22, gy + 34);
    ctx.fillStyle = r2.pass ? '#4ADE80' : '#FCA5A5';
    ctx.font = '700 42px "Space Grotesk", sans-serif';
    ctx.fillText(`${r2.s11.toFixed(1)} dB`, gx + 22, gy + 90);

    ctx.fillStyle = '#E2E8F0'; ctx.font = '600 17px "Space Grotesk", sans-serif';
    ctx.fillText(`VSWR = ${r2.vswr.toFixed(2)}   |   Reflected = ${r2.refPct.toFixed(1)}%`, gx + 22, gy + 132);
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 15px "Space Grotesk", sans-serif';
    ctx.fillText('Target: S₁₁ ≤ −25.0 dB', gx + 22, gy + 168);

    // S11 progress bar (0 dB -> -40 dB)
    const barW = gw - 44;
    ctx.fillStyle = '#1E293B'; ctx.fillRect(gx + 22, gy + 190, barW, 22);
    const sFrac = clamp(Math.abs(r2.s11) / 40, 0.03, 1);
    ctx.fillStyle = r2.pass ? '#4ADE80' : '#F59E0B';
    ctx.fillRect(gx + 22, gy + 190, barW * sFrac, 22);
    const thX = gx + 22 + barW * (25 / 40);
    ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(thX, gy + 182); ctx.lineTo(thX, gy + 220); ctx.stroke();

    ctx.fillStyle = r2.pass ? '#4ADE80' : '#94A3B8';
    ctx.font = '700 16px "Space Grotesk", sans-serif';
    ctx.fillText(r2.pass ? 'IMPEDANCE MATCHED ✓' : 'Slide y₀ until red wave vanishes', gx + 22, gy + 258);

    // Stickman beside SMA carving/celebrating
    drawArticulatedStickman(ctx, {
      x: 155, y: 382, scale: 0.92, facing: 1,
      pose: r2.pass ? 'celebrate' : state.r2CarveTimer > 0 ? 'push' : 'point',
      phase: state.stickPhase,
      ink: '#F8FAFC', accent: r2.pass ? '#4ADE80' : '#E2984B', headFill: '#101827',
      emotion: r2.pass ? 'happy' : 'effort', gloves: true,
    });

    if (elStatus) {
      elStatus.innerHTML = `R_in = <strong>${r2.rin.toFixed(2)} Ω</strong> &nbsp;|&nbsp; VSWR = <strong style="color:${r2.pass ? '#4ADE80' : '#FCA5A5'}">${r2.vswr.toFixed(2)}</strong> &nbsp;|&nbsp; S₁₁ = <strong style="color:${r2.pass ? '#4ADE80' : '#FCA5A5'}">${r2.s11.toFixed(1)} dB</strong>`;
    }
  }

  function drawRound3(r3) {
    const cy = 225;
    const throatX = 305;
    const mouthX = clamp(390 + state.r3l * 12.2, 490, 740);
    const halfH = 104;

    // UG-39/U Flange & WR-90 Waveguide
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(throatX - 64, cy - 42, 14, 84);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(throatX - 50, cy - 22, 50, 44);

    // Conical Horn Shell
    const grad = ctx.createLinearGradient(throatX, cy - halfH, throatX, cy + halfH);
    grad.addColorStop(0, '#D9A744');
    grad.addColorStop(0.5, '#F3D17A');
    grad.addColorStop(1, '#9A6B20');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(throatX, cy - 22);
    ctx.lineTo(mouthX, cy - halfH);
    ctx.lineTo(mouthX, cy + halfH);
    ctx.lineTo(throatX, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved spherical wavefront arcs inside horn showing quadratic phase error s
    const bend = clamp(r3.sVal * 95, 16, 108);
    ctx.strokeStyle = r3.pass ? '#4ADE80' : r3.sVal > 0.5 ? '#F87171' : '#60A5FA';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const p = (state.t * 0.45 + i / 4) % 1;
      const wx = throatX + 18 + p * (mouthX - throatX - 24);
      const wh = 20 + p * (halfH - 22);
      ctx.beginPath();
      ctx.moveTo(wx - bend * p * 0.42, cy - wh);
      ctx.quadraticCurveTo(wx + bend * p * 0.35, cy, wx - bend * p * 0.42, cy + wh);
      ctx.stroke();
    }

    // 10 GHz Target Satellite Dish at far right (x = 1135)
    const satX = 1135, satY = cy + Math.sin(state.t * 1.4) * 6;
    ctx.save();
    ctx.translate(satX, satY);
    // Solar panels
    ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#93C5FD'; ctx.lineWidth = 1.5;
    ctx.fillRect(-14, -84, 28, 48); ctx.strokeRect(-14, -84, 28, 48);
    ctx.fillRect(-14, 36, 28, 48); ctx.strokeRect(-14, 36, 28, 48);
    // Satellite bus + receiver dish
    ctx.fillStyle = '#CBD5E1'; ctx.fillRect(-20, -24, 42, 48);
    ctx.strokeStyle = r3.pass ? '#4ADE80' : '#F0C475'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-18, 0, 26, Math.PI * 0.65, Math.PI * 1.35); ctx.stroke();
    if (r3.pass) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-18, 0, 38 + Math.sin(state.t * 6) * 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    // Far-field Beam Reaching Toward Satellite!
    const isCollapsed = r3.sVal > 0.50;
    const beamReach = r3.pass ? (satX - mouthX - 36) : isCollapsed ? 225 : 295;
    ctx.fillStyle = r3.pass ? 'rgba(74, 222, 128, 0.25)' : isCollapsed ? 'rgba(248, 113, 113, 0.22)' : 'rgba(96, 165, 250, 0.22)';
    ctx.strokeStyle = r3.pass ? '#4ADE80' : isCollapsed ? '#F87171' : '#60A5FA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mouthX + 6, cy);
    if (isCollapsed) {
      ctx.bezierCurveTo(mouthX + 80, cy - 110, mouthX + 185, cy - 115, mouthX + 145, cy - 30);
      ctx.bezierCurveTo(mouthX + 215, cy - 18, mouthX + 215, cy + 18, mouthX + 145, cy + 30);
      ctx.bezierCurveTo(mouthX + 185, cy + 115, mouthX + 80, cy + 110, mouthX + 6, cy);
    } else {
      const spread = r3.pass ? 36 : 58;
      ctx.bezierCurveTo(mouthX + beamReach * 0.35, cy - spread, mouthX + beamReach, cy - spread * 0.35, mouthX + beamReach, cy);
      ctx.bezierCurveTo(mouthX + beamReach, cy + spread * 0.35, mouthX + beamReach * 0.35, cy + spread, mouthX + 6, cy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Top-right Gain Telemetry Pill (generous padding so λ never clips)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = r3.pass ? '#4ADE80' : 'rgba(148,163,184,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(814, 22, 444, 76, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = r3.pass ? '#4ADE80' : '#F0C475';
    ctx.font = '700 20px "Space Grotesk", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`Boresight Gain: ${r3.gainDb.toFixed(1)} dB  |  s = ${r3.sVal.toFixed(3)} λ`, 834, 52);
    ctx.fillStyle = r3.pass ? '#4ADE80' : '#94A3B8';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.fillText(r3.pass ? 'SATELLITE LINK LOCKED (20 dB OPTIMUM) ✓' : isCollapsed ? 'Phase Error Too High: Beam Split' : 'Tune l toward optimum 19.41 cm', 834, 79);

    // Stickman pulling lever behind UG-39/U flange + recoiling on 20 dB lock!
    drawArticulatedStickman(ctx, {
      x: r3.pass ? 132 : 168, y: 382, scale: 0.92, facing: 1,
      pose: r3.pass ? 'celebrate' : 'pull', phase: state.stickPhase,
      ink: '#F8FAFC', accent: r3.pass ? '#4ADE80' : '#F0C475', headFill: '#101827',
      emotion: r3.pass ? 'happy' : 'effort', gloves: true, tilt: r3.pass ? -0.1 : 0,
    });

    if (elStatus) {
      elStatus.innerHTML = `l = <strong>${state.r3l.toFixed(2)} cm</strong> &nbsp;|&nbsp; Rim Error s = <strong>${r3.sVal.toFixed(3)} λ</strong> &nbsp;|&nbsp; Gain = <strong style="color:${r3.pass ? '#4ADE80' : '#FCA5A5'}">${r3.gainDb.toFixed(1)} dB</strong>`;
    }
  }

  let lastNow = performance.now();
  function loop(now = performance.now()) {
    requestAnimationFrame(loop);
    const dt = clamp((now - lastNow) / 1000, 0.004, 0.1);
    lastNow = now;
    if (getActiveSlideIndex() !== 17) return; // Slide 18 (index 17)

    state.t += dt;
    state.stickPhase += dt * 8.5;
    if (state.r2CarveTimer > 0) state.r2CarveTimer = Math.max(0, state.r2CarveTimer - dt);

    ctx.fillStyle = '#0F1829';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle drafting grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    let passing = false;
    if (state.round === 0) {
      const r1 = calcRound1();
      drawRound1(r1);
      passing = r1.pass;
    } else if (state.round === 1) {
      const r2 = calcRound2();
      drawRound2(r2);
      passing = r2.pass;
    } else {
      const r3 = calcRound3();
      drawRound3(r3);
      passing = r3.pass;
    }

    // Framerate-independent lock-in detection (0.22s real time -> fires crisp lock audio + sparks!)
    if (passing && !state.solved[state.round]) {
      state.holdLock += dt;
      if (state.holdLock >= 0.22) {
        state.solved[state.round] = true;
        soundFX.play('lock');
        spawnSparks(640, 220, '#4ADE80', 28);
        spawnSparks(640, 220, '#F0C475', 14);
        updateScoreUI();
      }
    } else if (!passing) {
      state.holdLock = 0;
    }

    // Sparks overlay
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const p = state.sparks[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.life -= 0.028;
      if (p.life <= 0) { state.sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  buildControlsForRound();
  loop();
}
