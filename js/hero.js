/* Banner: split name into letters, cursor-driven weight hover (from v8), video freeze on end. */
(function () {
  function splitIntoLetters(el, word) {
    el.innerHTML = '';
    for (const ch of word) {
      const span = document.createElement('span');
      span.className = 'letter';
      span.textContent = ch;
      span.setAttribute('aria-hidden', 'true');
      el.appendChild(span);
    }
  }
  splitIntoLetters(document.getElementById('nameAlan'),   'Alan');
  splitIntoLetters(document.getElementById('nameThomas'), 'Thomas');

  const hero    = document.getElementById('hero');
  const bottom  = document.querySelector('.hero__bottom');
  const letters = Array.from(document.querySelectorAll('#heroName .letter'));

  const BASE_WEIGHT = 700;
  const MIN_WEIGHT  = 100;
  const RADIUS      = 300;

  let mx = -99999, my = -99999, rafId = null;

  function smoothstep(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function runEffect() {
    rafId = null;
    letters.forEach(letter => {
      const r  = letter.getBoundingClientRect();
      const d  = Math.hypot(mx - (r.left + r.width * 0.5), my - (r.top + r.height * 0.5));
      const prox = smoothstep(Math.max(0, 1 - d / RADIUS));
      const w = Math.round(BASE_WEIGHT + (MIN_WEIGHT - BASE_WEIGHT) * prox);
      letter.style.fontVariationSettings = `'wght' ${w}`;
    });
  }
  function resetEffect() {
    letters.forEach(l => { l.style.fontVariationSettings = ''; });
  }

  // the hero is a pointer-events:none overlay, so listen on the window
  // and only react while the banner text is actually showing
  window.addEventListener('mousemove', e => {
    if (parseFloat(bottom.style.opacity || '1') < 0.5) { if (hero.classList.contains('cursor-active')) leave(); return; }
    hero.classList.add('cursor-active');
    mx = e.clientX; my = e.clientY;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(runEffect);
  });
  function leave() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    mx = -99999; my = -99999;
    hero.classList.remove('cursor-active');
    resetEffect();
  }
  document.documentElement.addEventListener('mouseleave', leave);

  /* Video: autoplay muted; freeze on the last frame */
  const video = document.getElementById('heroVideo');
  if (video) {
    const start = () => { try { video.currentTime = 0; } catch (e) {} const p = video.play(); if (p && p.catch) p.catch(() => {}); };
    video.addEventListener('ended', () => video.pause());
    if (document.documentElement.classList.contains('is-loading')) {
      // the loading screen is up: hold the video on its first frame and start it as the screen fades away
      video.pause(); try { video.currentTime = 0; } catch (e) {}
      window.addEventListener('loader-leave', start, { once: true });
    } else start();
  }
})();
