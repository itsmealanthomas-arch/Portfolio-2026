/**
 * works.js — Perspective arc carousel driven by vertical scroll.
 *
 * Layout: a 600vh "scroll driver" div stays in the DOM. Inside it,
 * a sticky div stays anchored to the viewport. As the user scrolls
 * through the driver, scroll progress 0→1 is mapped to card index
 * 0→(N-1). A lerp smooths the index so cards glide rather than jump.
 *
 * Card transforms (per-card, relative to smoothIdx):
 *   delta = cardIndex - smoothIdx          (how far from centre)
 *   tx    = delta × SPREAD                 (horizontal spread)
 *   tz    = -|delta| × Z_OFFSET           (depth recession)
 *   ry    = -delta × ANGLE                 (perspective rotation)
 *   scale = 1 - |delta| × SCALE_STEP      (size falloff)
 */

(function () {
  'use strict';

  /* ── Constants ─────────────────────────────────────────────── */
  var SPREAD     = 480;   // px between card centres
  var ANGLE      = 42;    // deg rotateY per card position from centre
  var Z_OFFSET   = 220;   // px Z recession per card position from centre
  var SCALE_STEP = 0.22;  // scale reduction per card position from centre
  var LERP_SPEED = 0.08;  // 0–1; smaller = smoother/slower
  var MIN_SCALE  = 0.56;  // floor: very distant cards don't vanish entirely

  /* ── State ──────────────────────────────────────────────────── */
  var smoothIdx  = 0;
  var targetIdx  = 0;
  var rafId      = null;
  var hintHidden = false;

  /* ── DOM refs ───────────────────────────────────────────────── */
  var driver, sticky, cards, dots, hint, hero;

  function init() {
    driver = document.querySelector('.works-scroll-driver');
    sticky = document.querySelector('.works-sticky');
    cards  = Array.from(document.querySelectorAll('.work-card'));
    dots   = Array.from(document.querySelectorAll('.works-dot'));
    hint   = document.querySelector('.works-scroll-hint');
    hero   = document.querySelector('.hero');

    if (!driver || !cards.length) return;

    // Kick the render loop
    rafId = requestAnimationFrame(tick);
  }

  /* ── Scroll progress → target index ───────────────────────── */
  function getTarget() {
    var rect  = driver.getBoundingClientRect();
    var total = driver.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    var prog = -rect.top / total;
    prog = Math.min(1, Math.max(0, prog));
    return prog * (cards.length - 1);
  }

  /* ── Hero shrink ───────────────────────────────────────────── */
  function updateHero(prog) {
    if (!hero) return;
    // prog: 0 when works section just entered, 1 when fully committed
    // Clamp to a gentle range so it doesn't over-shrink
    var p        = Math.min(1, Math.max(0, prog * 3)); // ramp up quickly
    var scale    = 1 - p * 0.14;                        // 1 → 0.86
    var radius   = p * 24;                              // 0 → 24px
    hero.style.transform    = 'scale(' + scale + ')';
    hero.style.borderRadius = radius + 'px';
  }

  /* ── Main RAF tick ─────────────────────────────────────────── */
  function tick() {
    rafId = requestAnimationFrame(tick);

    var newTarget = getTarget();

    // Detect how far into the works section we are (0 → 1)
    var rect  = driver.getBoundingClientRect();
    var total = driver.offsetHeight - window.innerHeight;
    var prog  = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;

    // Hide scroll hint after first meaningful scroll
    if (!hintHidden && prog > 0.03 && hint) {
      hint.classList.add('is-hidden');
      hintHidden = true;
    }

    // Hero shrink: apply as soon as the works section appears
    // rect.top goes from +vh (before) to 0 (at top) to negative (scrolled in)
    var entryProg = rect.top < window.innerHeight
      ? Math.min(1, (window.innerHeight - rect.top) / window.innerHeight)
      : 0;
    updateHero(entryProg);

    // Skip lerp if far from target (snap on first load)
    if (Math.abs(newTarget - smoothIdx) > 0.001) {
      smoothIdx += (newTarget - smoothIdx) * LERP_SPEED;
    } else {
      smoothIdx = newTarget;
    }

    targetIdx = Math.round(smoothIdx);

    // Position cards
    cards.forEach(function (card, i) {
      var delta    = i - smoothIdx;
      var absDelta = Math.abs(delta);
      var tx       = delta * SPREAD;
      var tz       = -absDelta * Z_OFFSET;
      var ry       = -delta * ANGLE;
      var scale    = Math.max(MIN_SCALE, 1 - absDelta * SCALE_STEP);

      card.style.transform =
        'translateX(' + tx + 'px) ' +
        'translateZ(' + tz + 'px) ' +
        'rotateY('    + ry + 'deg) ' +
        'scale('      + scale + ')';

      // z-index: centre card on top
      card.style.zIndex = Math.round(10 - absDelta * 3);

      // Centre-card highlight
      var isCentre = Math.abs(delta) < 0.4;
      card.classList.toggle('is-centre', isCentre);
    });

    // Dots
    dots.forEach(function (dot, i) {
      dot.classList.toggle('is-active', i === targetIdx);
    });
  }

  /* ── Boot ───────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
