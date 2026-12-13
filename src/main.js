import 'katex/dist/katex.min.css';
import './styles.css';
import renderMathInElement from 'katex/contrib/auto-render';
import gsap from 'gsap';
import { createThreeScenes } from './threeScenes.js';
import { StickmanTransitionDirector, initBonusFinale } from './stickmanTransitions.js';
import { initInteractiveControls } from './interactiveControls.js';

const stage = document.getElementById('deck-stage');
const slides = Array.from(document.querySelectorAll('.slide'));
const total = slides.length;
const fill = document.getElementById('progress-fill');
const counter = document.getElementById('slide-counter');
const transCanvas = document.getElementById('transition-canvas');
const director = new StickmanTransitionDirector(transCanvas);

let current = 0;
const getActiveSlideIndex = () => current;

function fitViewport() {
  const scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitViewport);
fitViewport();

function animateSlideEntrance(slideEl) {
  const items = slideEl.querySelectorAll('.anim');
  if (!items.length) return;
  gsap.killTweensOf(items);
  gsap.fromTo(
    items,
    { opacity: 0, y: 22 },
    { opacity: 1, y: 0, duration: 0.58, stagger: 0.075, ease: 'power3.out', clearProps: 'transform' }
  );
}

function updateChrome(idx) {
  fill.style.width = `${((idx + 1) / total) * 100}%`;
  counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  stage.classList.toggle('on-navy', slides[idx].classList.contains('hero-navy'));
}

function goTo(targetIdx) {
  if (targetIdx < 0 || targetIdx >= total || targetIdx === current || director.busy) return;
  const vid = document.getElementById('intro-video');
  if (current === 1 && vid && !vid.paused) vid.pause();

  const dir = targetIdx > current ? 1 : -1;
  const transIdx = dir > 0 ? current : targetIdx;
  const fromEl = slides[current];
  const toEl = slides[targetIdx];
  current = targetIdx;
  updateChrome(current);
  director.run(fromEl, toEl, transIdx, dir, () => {
    animateSlideEntrance(toEl);
  });
}

window.DeckGo = goTo;

document.getElementById('btn-next').addEventListener('click', () => goTo(current + 1));
document.getElementById('btn-prev').addEventListener('click', () => goTo(current - 1));
document.getElementById('btn-fs').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
});

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    e.preventDefault();
    goTo(current + 1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    goTo(current - 1);
  } else if (e.key === 'Home') {
    goTo(0);
  } else if (e.key === 'End') {
    goTo(total - 1);
  }
});

// Boot KaTeX, Three.js 3D models, interactive physics widgets & Slide 18 Bonus Finale
renderMathInElement(document.body, {
  delimiters: [
    { left: '$$', right: '$$', display: true },
    { left: '\\(', right: '\\)', display: false },
  ],
  throwOnError: false,
});

const threeCtrl = createThreeScenes(getActiveSlideIndex);
initInteractiveControls(threeCtrl, getActiveSlideIndex);
initBonusFinale(getActiveSlideIndex);
updateChrome(0);
animateSlideEntrance(slides[0]);
window.__DECK_READY = true;
