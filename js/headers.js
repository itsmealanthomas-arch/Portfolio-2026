/* About Me / More Works titles: pinned at first, then they scroll up and fade as the section moves. */
(function () {
  const pairs = [
    [document.getElementById("about-scroll-wrapper"), document.querySelector(".about-section-header")],
    [document.getElementById("mw-scroll-wrapper"), document.querySelector(".mw-section-header")],
  ].filter(([w, h]) => w && h);
  const shown = new WeakMap();
  const FADE = 260; // px of scroll over which the title fades while moving up
  function tick() {
    for (const [w, h] of pairs) {
      const top = w.getBoundingClientRect().top;
      const off = Math.max(0, -top);
      // title scramble-in when its section arrives; re-arms when scrolled back above it
      const t = h.querySelector("[class$=section-title]");
      if (t && window.TextFx) {
        if (top < innerHeight * 0.5 && top > -innerHeight && !shown.get(h)) { shown.set(h, true); TextFx.scramble(t, t.dataset.fxText || t.textContent, 600); }
        else if (top > innerHeight) shown.set(h, false);
      }
      h.style.setProperty("--hy", -off + "px");
      h.style.setProperty("--ho", Math.max(0, 1 - off / FADE).toFixed(3));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

/* coming back from a case study: return to the exact card that was opened */
(function () {
  const y = sessionStorage.getItem("swReturn");
  if (y === null) return;
  sessionStorage.removeItem("swReturn");
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const target = +y;
  const jump = () => {
    if (window.__lenis && window.__lenis.scrollTo) window.__lenis.scrollTo(target, { immediate: true, force: true });
    window.scrollTo(0, target);
  };
  // the page height is built by scripts, so keep re-applying until it can hold the target
  let tries = 0;
  (function apply() {
    jump();
    const ok = Math.abs(window.scrollY - target) < 2 || document.documentElement.scrollHeight - innerHeight < target;
    if (!(ok && tries > 3) && ++tries < 40) setTimeout(apply, 50);
  })();
  window.addEventListener("load", jump);
})();