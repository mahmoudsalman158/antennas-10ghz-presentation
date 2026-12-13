/**
 * ============================================================================
 * INTERACTIVE ENGINEERING CONTROLS, LIVE KATEX UPDATERS & 2D TECHNICAL PLOTS
 * Couples live sliders & toggles straight into the Three.js 3D models
 * ============================================================================
 */
import katex from 'katex';
import { soundFX } from './soundEngine.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function renderTex(el, tex, display = true) {
  if (!el) return;
  katex.render(tex, el, { displayMode: display, throwOnError: false });
}

export function initInteractiveControls(threeCtrl, getActiveSlideIndex, stickActors = null) {
  // Generic Internal 3D / 2D Schematic Tab Switchers across Slides 3, 7, 8, 12, 13, 16, 17
  const paneSwitchers = {};
  document.querySelectorAll('[data-pane-group]').forEach((group) => {
    const groupName = group.dataset.paneGroup;
    const btns = Array.from(group.querySelectorAll('[data-pane-target]'));
    const overlayIds = btns
      .map((b) => b.dataset.paneTarget)
      .filter((id) => document.getElementById(id)?.classList.contains('diagram-overlay'));
    const activate = (targetId, silent = false) => {
      btns.forEach((x) => x.classList.toggle('active', x.dataset.paneTarget === targetId));
      if (!silent) soundFX.play('click');
      overlayIds.forEach((oid) => {
        const el = document.getElementById(oid);
        if (el) el.classList.toggle('show', oid === targetId);
      });
    };
    paneSwitchers[groupName] = activate;
    btns.forEach((btn) => btn.addEventListener('click', () => activate(btn.dataset.paneTarget, false)));
  });

  // Slide 3: 14.38 Live Coaxial Probe Sliders -> updates KaTeX, Three.js 3D model, & Stickman Actor
  const sliderH = document.getElementById('slider-h');
  const sliderD = document.getElementById('slider-d');
  const valH = document.getElementById('val-h');
  const valD = document.getElementById('val-d');
  const readEq = document.getElementById('lab-1438-eq');
  const resetBtn = document.getElementById('btn-1438-reset');

  if (sliderH && sliderD) {
    const lam0 = 3.0, er = 2.2, eta0 = 120 * Math.PI;
    const k = (2 * Math.PI * Math.sqrt(er)) / lam0;
    const sync = (actorKind = null) => {
      const h = parseFloat(sliderH.value);
      const d = parseFloat(sliderD.value);
      valH.textContent = `${h.toFixed(4)} cm`;
      valD.textContent = `${d.toFixed(3)} cm`;
      const xf = -((eta0 * h) / lam0) * (Math.log((k * d) / 4) + 0.5772);
      renderTex(readEq, String.raw`X_f = -\frac{\eta_0 h}{\lambda_0}\left[\ln\!\left(\frac{kd}{4}\right)+0.5772\right] = \mathbf{+j${xf.toFixed(2)}\;\Omega}`);
      if (threeCtrl.updateProbe3D) threeCtrl.updateProbe3D(h, d);
      if (actorKind && stickActors) stickActors.onProbeAdjust(h, d, actorKind);
    };
    sliderH.addEventListener('input', () => { paneSwitchers.s3?.('s3-3d', true); soundFX.play('tick'); sync('h'); });
    sliderD.addEventListener('input', () => { paneSwitchers.s3?.('s3-3d', true); soundFX.play('tick'); sync('d'); });
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        soundFX.play('lock');
        sliderH.value = '0.1575'; sliderD.value = '0.100'; sync();
        if (stickActors) stickActors.onProbeMode('reset');
      });
    }
    sync();
  }

  // Slide 3: 3D Hardware Assembly View Toggles (Cutaway / Inductor Model / Solid PCB)
  const probeModeBtns = document.querySelectorAll('[data-probe-mode]');
  probeModeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      paneSwitchers.s3?.('s3-3d', true);
      probeModeBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (threeCtrl.setProbeMode) threeCtrl.setProbeMode(b.dataset.probeMode);
      if (stickActors) stickActors.onProbeMode(b.dataset.probeMode);
    });
  });

  // Slide 4: √ε_r Cancellation Toggle
  const btnCancel = document.getElementById('btn-cancel-toggle');
  const stageCancel = document.getElementById('cancel-stage');
  const resCancel = document.getElementById('cancel-result-card');
  if (btnCancel && stageCancel) {
    let cancelled = false;
    btnCancel.addEventListener('click', () => {
      cancelled = !cancelled;
      soundFX.play(cancelled ? 'lock' : 'click');
      stageCancel.classList.toggle('cancel-active', cancelled);
      if (resCancel) resCancel.style.opacity = cancelled ? '1' : '0.38';
      btnCancel.textContent = cancelled ? 'Restore Original Formula' : 'Cancel √εᵣ and 2π';
    });
  }

  // Slide 5: 4-Step Progressive Reveal (all 4 readable on load matching PPTX; click Next Step to cycle)
  const steps5 = document.querySelectorAll('#s5-steps .step-item');
  const btnNext5 = document.getElementById('btn-s5-next');
  if (steps5.length) {
    let count = steps5.length;
    const apply = () => steps5.forEach((el, i) => {
      el.classList.toggle('revealed', i < count);
      el.classList.toggle('dimmed', i >= count);
    });
    steps5.forEach((el, i) => el.addEventListener('click', () => { count = i + 1; soundFX.play('click'); apply(); }));
    if (btnNext5) btnNext5.addEventListener('click', () => { count = count >= steps5.length ? 1 : count + 1; soundFX.play('click'); apply(); });
    apply();
  }

  // Slide 6: Sign Inverter Verification
  const btnSign = document.getElementById('btn-sign-toggle');
  const cardSign = document.getElementById('sign-status-card');
  const eqSign = document.getElementById('sign-eq-display');
  const descSign = document.getElementById('sign-desc-display');
  if (btnSign && cardSign) {
    let hasMinus = true;
    const render = () => {
      if (hasMinus) {
        cardSign.style.borderColor = '#A7F3D0';
        cardSign.style.borderLeftColor = '#14804A';
        cardSign.style.background = '#ECFDF5';
        renderTex(eqSign, String.raw`X_f = -19.792 \times (-1.9782) = \mathbf{+39.15\;\Omega} \;\;(+j39.15\;\Omega)`);
        descSign.textContent = 'Physically valid inductive reactance. The leading minus cancels the negative logarithm term.';
        descSign.style.color = '#14532D';
        btnSign.textContent = 'Simulate Omitting Leading Minus Sign';
      } else {
        cardSign.style.borderColor = '#FECACA';
        cardSign.style.borderLeftColor = '#C83228';
        cardSign.style.background = '#FEF2F2';
        renderTex(eqSign, String.raw`X_f = (+19.792) \times (-1.9782) = -39.15\;\Omega \;\;(-j39.15\;\Omega)`);
        descSign.textContent = 'Sign error: negative reactance implies capacitive behavior, contradicting the physical probe inductor.';
        descSign.style.color = '#991B1B';
        btnSign.textContent = 'Restore Leading Minus Sign (−)';
      }
    };
    btnSign.addEventListener('click', () => { hasMinus = !hasMinus; soundFX.play(hasMinus ? 'lock' : 'click'); render(); });
    render();
  }

  // Slide 7: Coupled cos² Resistance Curve + Live Carved Patch Cutout (mirrors Fig. 3 interactively!)
  const c7 = document.getElementById('lab-s7-canvas');
  const read7 = document.getElementById('lab-s7-readout');
  if (c7) {
    c7.width = 1040; c7.height = 560;
    const ctx = c7.getContext('2d');
    const L = 0.9068;
    const x0 = 330, x1 = 910, span = x1 - x0;
    let probeFrac = 0.2418 / (L * 0.5); // starts right on the exact matched y0 = 0.2418 cm point!
    let wasCurveMatched = true, waveT = 0;

    c7.addEventListener('mousemove', (e) => {
      const rect = c7.getBoundingClientRect();
      const pxMouse = ((e.clientX - rect.left) / rect.width) * c7.width;
      probeFrac = clamp((pxMouse - x0) / span, 0, 1);
      const yCm = probeFrac * (L * 0.5);
      const rVal = 152.44 * Math.pow(Math.cos((Math.PI * yCm) / L), 2);
      const nowMatch = Math.abs(rVal - 68.27) < 4.5;
      if (nowMatch && !wasCurveMatched) soundFX.play('lock', 0.7);
      wasCurveMatched = nowMatch;
    });

    const draw = () => {
      requestAnimationFrame(draw);
      if (getActiveSlideIndex() !== 7) return;
      waveT += 0.08;
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c7.width, c7.height);

      // --- TOP HALF: R_in(y) = 152.44 * cos²(πy / L) Curve ---
      const yTop = 58, yBase = 236;
      ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x0, yTop - 10); ctx.lineTo(x0, yBase); ctx.lineTo(x1 + 26, yBase); ctx.stroke();

      const yZc = yBase - (68.27 / 160) * (yBase - yTop);
      ctx.strokeStyle = '#14804A'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(x0, yZc); ctx.lineTo(x1 + 12, yZc); ctx.stroke(); ctx.setLineDash([]);

      ctx.font = '700 16px "Space Grotesk", sans-serif'; ctx.textAlign = 'right';
      ctx.fillStyle = '#14804A'; ctx.fillText('Z_c = 68.27 Ω', x0 - 14, yZc + 5);
      ctx.fillStyle = '#C83228'; ctx.fillText('152.44 Ω', x0 - 14, yBase - (152.44 / 160) * (yBase - yTop) + 5);
      ctx.fillStyle = '#64748B'; ctx.fillText('0 Ω', x0 - 14, yBase + 5);

      ctx.strokeStyle = '#1D5BFF'; ctx.lineWidth = 4.2;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const f = i / 120;
        const yVal = 152.44 * Math.pow(Math.cos(Math.PI * 0.5 * f), 2);
        const px = x0 + f * span, py = yBase - (yVal / 160) * (yBase - yTop);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      const yCm = probeFrac * (L * 0.5);
      const rVal = 152.44 * Math.pow(Math.cos((Math.PI * yCm) / L), 2);
      const gamma = Math.abs((rVal - 68.27) / (rVal + 68.27));
      const vswr = (1 + gamma) / Math.max(0.001, 1 - gamma);
      const px = x0 + probeFrac * span, py = yBase - (rVal / 160) * (yBase - yTop);
      const isMatch = Math.abs(rVal - 68.27) < 4.5;

      // Axis labels
      ctx.fillStyle = '#475569'; ctx.font = '600 14.5px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('y = 0 (Edge)', x0 + 22, yBase + 22);
      ctx.fillText('L / 2 = 0.4534 cm (Center)', x1 - 40, yBase + 22);

      // --- BOTTOM HALF: Synchronized Carved Copper Patch (exact Fig. 3 geometry!) ---
      const patchX = x0, patchY = 286, patchW = 635, patchH = 224;
      const patchMidY = patchY + patchH * 0.5;
      const insetPx = clamp(px - patchX, 0, span * 0.94);

      // Vertical alignment dashed line dropping from curve point straight onto the carved inset slot!
      ctx.strokeStyle = isMatch ? '#14804A' : '#C26D2D';
      ctx.lineWidth = 2.4; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, patchY + 4); ctx.stroke();
      ctx.setLineDash([]);

      // Solid copper patch body
      ctx.fillStyle = '#C67332'; ctx.strokeStyle = '#7C3E10'; ctx.lineWidth = 2.5;
      ctx.fillRect(patchX, patchY, patchW, patchH);
      ctx.strokeRect(patchX, patchY, patchW, patchH);

      // Carved white inset recess opening live to depth insetPx!
      if (insetPx > 2) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(patchX - 2, patchMidY - 38, insetPx + 2, 76);
        ctx.strokeStyle = '#7C3E10'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(patchX, patchMidY - 38); ctx.lineTo(patchX + insetPx, patchMidY - 38);
        ctx.lineTo(patchX + insetPx, patchMidY + 38); ctx.lineTo(patchX, patchMidY + 38);
        ctx.stroke();
      }

      // Microstrip feed strip entering from left (x = 58) straight into inset depth!
      const feedStart = 58;
      const feedLen = (patchX - feedStart) + insetPx + 2;
      ctx.fillStyle = '#D9863D'; ctx.strokeStyle = '#7C3E10'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(feedStart, patchMidY - 17, feedLen, 34, 4); ctx.fill(); ctx.stroke();

      // Animated traveling wave inside feed line (pure white smooth when matched, amber/red ripple if mismatched)
      ctx.strokeStyle = isMatch ? '#FFFFFF' : '#FEF2F2';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let x = feedStart + 14; x <= patchX + insetPx - 8; x += 5) {
        const yw = patchMidY + Math.sin(x * 0.065 - waveT) * 9 + (isMatch ? 0 : Math.sin(x * 0.065 + waveT * 1.15) * (gamma * 11));
        if (x === feedStart + 14) ctx.moveTo(x, yw); else ctx.lineTo(x, yw);
      }
      ctx.stroke();

      // Clean Fig. 3 callout labels on feed & patch
      ctx.font = '700 17px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#1D5BFF'; ctx.fillText('Z_c = 68.27 Ω', (feedStart + patchX) * 0.5, patchMidY - 34);
      ctx.fillStyle = isMatch ? '#14804A' : '#64748B';
      ctx.font = '600 15px "Space Grotesk", sans-serif';
      ctx.fillText(isMatch ? 'Matched Planar Transition' : `Mismatched (VSWR = ${vswr.toFixed(2)})`, (feedStart + patchX) * 0.5, patchMidY + 46);

      // Patch interior label + live match pill
      const patchTextX = Math.max(patchX + insetPx + 145, patchX + patchW * 0.64);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 18px "Space Grotesk", sans-serif';
      ctx.fillText('PATCH LENGTH L = 0.9068 cm', patchTextX, patchY + 72);

      const pillW = 248, pillH = 38;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = isMatch ? '#14804A' : '#C83228'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(patchTextX - pillW * 0.5, patchY + 114, pillW, pillH, 19); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isMatch ? '#14804A' : '#C83228'; ctx.font = '700 16px "Space Grotesk", sans-serif';
      ctx.fillText(`|Γ| = ${gamma.toFixed(2)}  |  VSWR = ${vswr.toFixed(2)}`, patchTextX, patchY + 139);

      // Live dimension bracket under inset cutout
      if (insetPx > 26) {
        const by = patchY + patchH - 22;
        ctx.strokeStyle = isMatch ? '#14804A' : '#FFFFFF'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(patchX, by); ctx.lineTo(patchX + insetPx, by); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = isMatch ? '#14804A' : '#7C3E10'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(patchX + insetPx * 0.5 - 56, by + 6, 112, 26, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isMatch ? '#14804A' : '#0E1C36'; ctx.font = '700 14px "Space Grotesk", sans-serif';
        ctx.fillText(`${yCm.toFixed(4)} cm`, patchX + insetPx * 0.5, by + 24);
      }

      // Curve probe marker + live floating readout tag
      ctx.fillStyle = isMatch ? '#14804A' : '#C26D2D';
      ctx.beginPath(); ctx.arc(px, py, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();

      const tagX = clamp(px + 92, x0 + 95, x1 - 75);
      const tagY = Math.max(46, py - 34);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = isMatch ? '#14804A' : '#C26D2D'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(tagX - 88, tagY - 18, 176, 32, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isMatch ? '#14804A' : '#0E1C36'; ctx.font = '700 15px "Space Grotesk", sans-serif';
      ctx.fillText(`y = ${yCm.toFixed(4)} cm`, tagX, tagY + 3);

      if (read7) {
        read7.innerHTML = `Position y = <strong>${yCm.toFixed(4)} cm</strong> &nbsp;|&nbsp; Input Resistance R_in(y) = <strong>${rVal.toFixed(2)} Ω</strong>${isMatch ? ' &nbsp;|&nbsp; <strong style="color:#14804A;">Matched to Z_c = 68.27 Ω</strong>' : ''}`;
      }
    };
    draw();
  }

  // Slide 8: 3D Fringing Field Focus Buttons
  const fringeBtns = document.querySelectorAll('[data-fringe]');
  const fringeHint = document.getElementById('lab-s8-hint');
  const fMsgs = {
    both: 'Combined air and substrate fields produce effective dielectric constant ε_reff = 1.8216 (strictly between 1.0 and 2.2).',
    air: 'Air Region (ε = 1.0): Warm amber fringing arcs travel above the copper strip, lowering effective permittivity.',
    sub: 'Substrate Region (εᵣ = 2.2): Straight cobalt field columns remain confined under the wide microstrip line.',
  };
  fringeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      paneSwitchers.s8?.('s8-3d', true);
      fringeBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (threeCtrl.setFringingFocus) threeCtrl.setFringingFocus(b.dataset.fringe);
      if (fringeHint) fringeHint.textContent = fMsgs[b.dataset.fringe] || '';
    });
  });

  // Slide 9: Z_c Inspector
  const zcBtns = document.querySelectorAll('[data-zc-part]');
  const zcOut = document.getElementById('zc-inspector-msg');
  const zcMsgs = {
    num: 'Numerator: Free-space intrinsic impedance 120π = 376.991 Ω.',
    eps: 'Effective permittivity square root: √1.8216 = 1.3497.',
    br: 'Wide-strip geometry bracket: 1.8946 + 1.393 + 0.667 ln(3.3386) = 4.0917.',
    res: 'Final division: 376.991 / (1.3497 × 4.0917) = 68.27 Ω characteristic impedance.',
  };
  zcBtns.forEach((b) => {
    b.addEventListener('click', () => {
      zcBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (zcOut) zcOut.textContent = zcMsgs[b.dataset.zcPart] || '';
    });
  });

  // Slide 11: DEG vs RAD Toggle
  const btnDeg = document.getElementById('btn-mode-deg');
  const btnRad = document.getElementById('btn-mode-rad');
  const eqDegRad = document.getElementById('degrad-eq');
  const barDegRad = document.getElementById('degrad-bar');
  const verdDegRad = document.getElementById('degrad-verdict');
  if (btnDeg && btnRad) {
    const setMode = (isRad) => {
      btnRad.classList.toggle('active-tab', isRad);
      btnDeg.classList.toggle('active-tab', !isRad);
      if (isRad) {
        renderTex(eqDegRad, String.raw`y_0 = \frac{0.9068}{\pi}\times \mathbf{0.8377\text{ rad}} = \mathbf{0.2418\text{ cm}} \;\;(26.7\%\text{ of }L)`);
        barDegRad.style.width = '26.7%'; barDegRad.style.background = '#14804A';
        verdDegRad.textContent = 'Valid depth: y₀ = 0.2418 cm sits cleanly inside patch length L = 0.9068 cm.';
        verdDegRad.style.color = '#14804A';
      } else {
        renderTex(eqDegRad, String.raw`y_0 = \frac{0.9068}{\pi}\times 48.0^\circ = 13.85\text{ cm} \;\;(15.3\times\text{ larger than }L)`);
        barDegRad.style.width = '100%'; barDegRad.style.background = '#C83228';
        verdDegRad.textContent = 'Unit mismatch: substituting degrees directly with π produces 13.85 cm, exceeding the entire patch.';
        verdDegRad.style.color = '#C83228';
      }
    };
    btnDeg.addEventListener('click', () => { soundFX.play('click'); setMode(false); });
    btnRad.addEventListener('click', () => { soundFX.play('lock'); setMode(true); });
    setMode(true);
  }

  // Slide 12: Live 3D Inset-Carving Slider -> updates metrics (incl. S11 dB) & Three.js 3D Patch!
  const sliderY0 = document.getElementById('slider-y0');
  const btnSnapY0 = document.getElementById('btn-y0-snap');
  const statsY0 = document.getElementById('lab-s12-stats');
  if (sliderY0) {
    const L = 0.9068, R0 = 152.44, Zc = 68.27;
    let wasMatched = false;
    const syncY0 = (fromUser = false, snapped = false) => {
      const y0 = parseFloat(sliderY0.value);
      const rin = R0 * Math.pow(Math.cos((Math.PI * y0) / L), 2);
      const gamma = Math.abs((rin - Zc) / (rin + Zc));
      const vswr = (1 + gamma) / Math.max(0.001, 1 - gamma);
      const s11Db = 20 * Math.log10(Math.max(0.001, gamma));
      const refPct = gamma * gamma * 100;
      const matched = gamma < 0.02;
      if (fromUser) {
        if (matched && !wasMatched) soundFX.play('lock');
        else soundFX.play('tick');
      }
      wasMatched = matched;
      if (statsY0) {
        statsY0.innerHTML =
          `<span>y₀ = <strong style="color:#F0C475">${y0.toFixed(4)} cm</strong></span>` +
          `<span>R_in(y₀) = <strong style="color:${matched ? '#4ADE80' : '#93C5FD'}">${rin.toFixed(2)} Ω</strong></span>` +
          `<span>|Γ| = <strong style="color:${matched ? '#4ADE80' : '#FCA5A5'}">${gamma.toFixed(3)}</strong></span>` +
          `<span>VSWR = <strong style="color:${matched ? '#4ADE80' : '#FCA5A5'}">${vswr.toFixed(2)}</strong></span>` +
          `<span>S₁₁ = <strong style="color:${matched ? '#4ADE80' : '#FCA5A5'}">${s11Db.toFixed(1)} dB</strong></span>` +
          `<span>Refl = <strong style="color:${matched ? '#4ADE80' : '#FCA5A5'}">${refPct.toFixed(1)}%</strong></span>`;
      }
      if (threeCtrl.updateInset3D) threeCtrl.updateInset3D(y0);
      if ((fromUser || snapped) && stickActors) stickActors.onInsetCarve(y0, matched, snapped);
    };
    sliderY0.addEventListener('input', () => { paneSwitchers.s12?.('s12-3d', true); syncY0(true, false); });
    if (btnSnapY0) {
      btnSnapY0.addEventListener('click', () => {
        paneSwitchers.s12?.('s12-3d', true);
        sliderY0.value = '0.2418';
        soundFX.play('lock');
        syncY0(false, true);
      });
    }
    syncY0(false, false);
  }

  // Slide 12: Camera View Preset Buttons (Isometric / Top PCB)
  const insetViewBtns = document.querySelectorAll('[data-inset-view]');
  insetViewBtns.forEach((b) => {
    b.addEventListener('click', () => {
      paneSwitchers.s12?.('s12-3d', true);
      insetViewBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (threeCtrl.setInsetCameraView) threeCtrl.setInsetCameraView(b.dataset.insetView);
    });
  });

  // Slide 13: 15 dB vs 20 dB Converter
  const g15 = document.getElementById('btn-gain-15');
  const g20 = document.getElementById('btn-gain-20');
  const gBar = document.getElementById('gain-linear-bar');
  const gTxt = document.getElementById('gain-linear-val');
  if (g15 && g20) {
    const setG = (is20) => {
      g20.classList.toggle('active-tab', is20);
      g15.classList.toggle('active-tab', !is20);
      if (gBar) gBar.style.width = is20 ? '100%' : '31.6%';
      if (gTxt) gTxt.textContent = is20 ? '20 dB  ⇒  D_c = 100 (Target Linear Directivity)' : '15 dB  ⇒  D_ref = 31.6 (Reference Standard Horn)';
    };
    g15.addEventListener('click', () => { soundFX.play('click'); setG(false); });
    g20.addEventListener('click', () => { soundFX.play('lock'); setG(true); });
    setG(true);
  }

  // Slide 14: Live Conical Horn Phase-Error Simulator
  const c14 = document.getElementById('lab-s14-canvas');
  const sl14 = document.getElementById('slider-horn-l');
  const opt14 = document.getElementById('btn-horn-opt');
  const st14 = document.getElementById('lab-s14-status');
  if (c14 && sl14) {
    c14.width = 1080; c14.height = 420;
    const ctx = c14.getContext('2d');
    let hornL = 19.41, t = 0, wasHornOpt = true;
    sl14.addEventListener('input', () => {
      hornL = parseFloat(sl14.value);
      const nowOpt = Math.abs(hornL - 19.41) < 0.6;
      if (nowOpt && !wasHornOpt) soundFX.play('lock');
      else soundFX.play('tick');
      wasHornOpt = nowOpt;
    });
    if (opt14) {
      opt14.addEventListener('click', () => {
        hornL = 19.41; sl14.value = '19.41'; wasHornOpt = true;
        soundFX.play('lock');
      });
    }

    const draw = () => {
      requestAnimationFrame(draw);
      if (getActiveSlideIndex() !== 14) return;
      t += 0.055;
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c14.width, c14.height);
      const dm = 13.22, lam = 3.0;
      const sVal = (dm * dm) / (8 * hornL * lam);
      const isOpt = Math.abs(hornL - 19.41) < 1.2;
      const isBad = sVal > 0.52;

      if (st14) {
        st14.innerHTML =
          `Slanted Length l = <strong>${hornL.toFixed(2)} cm</strong> &nbsp;|&nbsp; Rim Path Error s = <strong>${sVal.toFixed(3)} λ</strong> &nbsp;|&nbsp; ` +
          (isOpt ? '<strong style="color:#14804A;">Optimum Directivity Condition (ε_ap = 52.2%, 20 dB)</strong>'
            : isBad ? '<strong style="color:#C83228;">Excessive Phase Lag at Aperture Rim Distorts Main Lobe</strong>'
            : '<strong style="color:#C26D2D;">Over-Extended Horn: Minimal Gain Increase vs. Physical Length</strong>');
      }

      const throatX = 160, mouthX = clamp(260 + hornL * 14.5, 360, 685), cy = 210, halfH = 118;
      ctx.fillStyle = '#CBD5E1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      ctx.fillRect(75, cy - 26, 85, 52); ctx.strokeRect(75, cy - 26, 85, 52);

      ctx.fillStyle = isBad ? '#FEF2F2' : isOpt ? '#ECFDF5' : '#F8FAFC';
      ctx.strokeStyle = isBad ? '#C83228' : isOpt ? '#14804A' : '#1D5BFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(throatX, cy - 26); ctx.lineTo(mouthX, cy - halfH);
      ctx.lineTo(mouthX, cy + halfH); ctx.lineTo(throatX, cy + 26); ctx.closePath();
      ctx.fill(); ctx.stroke();

      const curveBend = clamp(sVal * 108, 18, 118);
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.25 + i / 4) % 1;
        const wx = throatX + 20 + p * (mouthX - throatX - 25);
        const wh = 24 + p * (halfH - 26);
        ctx.strokeStyle = isBad ? '#C83228' : isOpt ? '#14804A' : '#1D5BFF';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(wx - curveBend * p * 0.45, cy - wh);
        ctx.quadraticCurveTo(wx + curveBend * p * 0.38, cy, wx - curveBend * p * 0.45, cy + wh);
        ctx.stroke();
      }

      ctx.fillStyle = isBad ? 'rgba(200,50,40,0.16)' : isOpt ? 'rgba(20,128,74,0.18)' : 'rgba(29,91,255,0.14)';
      ctx.strokeStyle = isBad ? '#C83228' : isOpt ? '#14804A' : '#1D5BFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mouthX + 12, cy);
      if (isBad) {
        ctx.bezierCurveTo(mouthX + 90, cy - 102, mouthX + 190, cy - 112, mouthX + 150, cy - 32);
        ctx.bezierCurveTo(mouthX + 228, cy - 22, mouthX + 228, cy + 22, mouthX + 150, cy + 32);
        ctx.bezierCurveTo(mouthX + 190, cy + 112, mouthX + 90, cy + 102, mouthX + 12, cy);
      } else {
        const reach = isOpt ? 300 : 260, spread = isOpt ? 40 : 54;
        ctx.bezierCurveTo(mouthX + reach * 0.35, cy - spread, mouthX + reach, cy - spread * 0.5, mouthX + reach, cy);
        ctx.bezierCurveTo(mouthX + reach, cy + spread * 0.5, mouthX + reach * 0.35, cy + spread, mouthX + 12, cy);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    draw();
  }

  // Slide 15: Step Reveal
  const btnStep15 = document.getElementById('btn-s15-step');
  const cadD = document.getElementById('s15-dim-d');
  const cadL = document.getElementById('s15-dim-l');
  if (btnStep15 && cadD && cadL) {
    let st = 2;
    btnStep15.addEventListener('click', () => {
      st = (st + 1) % 3;
      soundFX.play('click');
      cadD.style.opacity = st >= 1 ? '1' : '0.28';
      cadL.style.opacity = st >= 2 ? '1' : '0.28';
      btnStep15.textContent = st === 0 ? 'Step 1: Reveal Aperture Diameter dₘ'
        : st === 1 ? 'Step 2: Reveal Slanted Length l'
        : 'Reset Step View';
    });
  }

  // Slide 16: Conical Horn RF Mode (Wavefronts / 3D Bessel Gain Pattern) & Body Finish
  const hornRfBtns = document.querySelectorAll('[data-horn-rf]');
  hornRfBtns.forEach((b) => {
    b.addEventListener('click', () => {
      paneSwitchers.s16?.('s16-3d', true);
      hornRfBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (threeCtrl.setHornRFMode) threeCtrl.setHornRFMode(b.dataset.hornRf);
      if (stickActors) stickActors.onHornRFMode(b.dataset.hornRf);
    });
  });

  const hornFinishBtns = document.querySelectorAll('[data-horn-finish]');
  hornFinishBtns.forEach((b) => {
    b.addEventListener('click', () => {
      paneSwitchers.s16?.('s16-3d', true);
      hornFinishBtns.forEach((x) => x.classList.remove('active-tab'));
      b.classList.add('active-tab');
      soundFX.play('click');
      if (threeCtrl.setHornFinish) threeCtrl.setHornFinish(b.dataset.hornFinish);
      if (stickActors) stickActors.onHornFinish(b.dataset.hornFinish);
    });
  });

  // Slide 17: Synthesis Cards
  const synCards = document.querySelectorAll('[data-syn]');
  const synNote = document.getElementById('syn-detail-bar');
  const synInfo = {
    p1: 'Problem 14.38 (Probe Feed): Compact rear-fed patch introducing +j39.15 Ω series inductive reactance, balanced via series capacitance or patch length trimming.',
    p2: 'Problem 14.14 (Inset Feed): All-planar PCB solution achieving VSWR = 1.00 by recessing the 68.27 Ω feed line y₀ = 0.2418 cm inside the copper patch.',
    p3: 'Problem 13.27 (Conical Horn): High-gain 3D aperture antenna delivering 20 dB (100×) directivity and high power handling for radar and satellite feeds.',
  };
  synCards.forEach((c) => {
    c.addEventListener('click', () => {
      synCards.forEach((x) => (x.style.borderColor = ''));
      c.style.borderColor = '#1D5BFF';
      soundFX.play('click');
      if (synNote) synNote.textContent = synInfo[c.dataset.syn] || '';
    });
  });
}
