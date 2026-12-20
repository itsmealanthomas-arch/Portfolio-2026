/* Click sound — plays assets/audio/click.mp3 (fetched at load, decoded on the first gesture, played via Web Audio so it is instant and overlap-safe). */
(function () {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const SRC = new URL("../assets/audio/click.mp3", document.currentScript.src).href;
  const VOLUME = 0.6;
  let ac = null, buf = null, raw = null, decoding = null, pending = false, last = 0;

  // fetch the file right away so it is ready before the first click
  fetch(SRC).then(r => r.arrayBuffer()).then(d => { raw = d; if (ac) decode(); }).catch(() => {});

  function ctx() {
    if (!ac) ac = new Ctx();
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function decode() {
    if (buf || decoding || !raw) return decoding;
    decoding = new Promise((res, rej) => ctx().decodeAudioData(raw.slice(0), res, rej))
      .then(b => { buf = b; decoding = null; if (pending) { pending = false; play(); } })
      .catch(() => { decoding = null; });
    return decoding;
  }
  function play() {
    const a = ctx(), g = a.createGain(), s = a.createBufferSource();
    g.gain.value = VOLUME;
    s.buffer = buf;
    s.connect(g).connect(a.destination);
    s.start();
  }
  function click() {
    const now = performance.now();
    if (now - last < 60) return;
    last = now;
    ctx();
    if (!buf) { pending = true; decode(); return; }   // not decoded yet: play as soon as it is, never drop the click
    play();
  }
  window.sfxClick = click;

  // unlock audio + decode on the first user gesture
  ["pointerdown", "keydown", "touchstart"].forEach(ev =>
    window.addEventListener(ev, () => { ctx(); decode(); }, { once: true, passive: true, capture: true }));

  // everything that can be clicked: links, buttons, roles, summary, dots, labels, inline handlers, the bio backdrop, anything flagged
  const CLICKABLE = "a[href], button, [role='button'], [role='menuitem'], [role='link'], [role='tab'], summary, label, .dot, .proj-nav-link, .bio__close, [onclick], [data-sfx], [tabindex]:not([tabindex='-1'])";
  const isClickable = (t) => !!(t && t.closest && (t.closest(CLICKABLE) || t.classList.contains("bio") || document.body.style.cursor === "pointer"));

  // sound on press (instant, and it starts before a page change can cut it off); keyboard activation has no press, so it plays on click
  document.addEventListener("pointerdown", (e) => { if (e.button === 0 && isClickable(e.target)) click(); }, true);
  document.addEventListener("click", (e) => { if (e.detail === 0 && isClickable(e.target)) click(); }, true);

  // links that open another page: hold the navigation a moment so the sound is not cut off by the page unloading
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    let u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    e.preventDefault();
    setTimeout(() => { location.href = u.href; }, 160);
  }, false);
})();
