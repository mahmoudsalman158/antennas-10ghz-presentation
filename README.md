# Microstrip & Horn Antennas (10 GHz Design Study)

Engineering presentation built with Vite, Three.js, GSAP, and KaTeX based on **C. A. Balanis, *Antenna Theory: Analysis and Design* (Chapters 13 & 14)**, supervised by **Dr. Esraa**.

## Covered Problems (10 GHz, λ₀ = 3.0 cm)
- **Problem 14.38:** Coaxial Probe Feed Inductive Reactance (`X_f = +j39.15 Ω`) on Rogers RT/duroid 5880 (`ε_r = 2.2`, `h = 0.1575 cm`) with bottom-mount 4-bolt SMA bulkhead feed.
- **Problem 14.14:** Microstrip Inset Feed Impedance Matching (`ε_reff = 1.8216`, `Z_c = 68.27 Ω`, `y₀ = 0.2418 cm`, `VSWR = 1.00`, `S₁₁ < -40 dB`) with edge-launch SMA geometry and fringing field analysis.
- **Problem 13.27:** Optimum-Directivity Conical Horn Design (`D_c = 20 dB = 100`, `ε_ap = 52.2%`, `d_m = 13.22 cm`, `l = 19.41 cm`, `2ψ_c = 39.81°`) with WR-90 UG-39/U flange geometry and circular-aperture Bessel far-field pattern.
- **Lab Challenge (Slide 18):** Three-round 10 GHz tuning exercise covering probe reactance reduction, inset reflection cancellation, and conical horn phase-error alignment.

## Local Development
```bash
npm install
npm run dev
npm run build
```
