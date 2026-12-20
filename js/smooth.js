/* Site-wide smooth scrolling (Lenis). Native scroll position is still the source of truth,
   so every scroll-driven section keeps working; this only eases the wheel/trackpad input. */
(function () {
  window.smoothTo = function (top) { window.scrollTo({ top, behavior: "smooth" }); };   // fallback
  if (typeof Lenis === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const lenis = new Lenis({
    lerp: 0.085,            // lower = silkier
    wheelMultiplier: 0.9,
    smoothWheel: true,
    syncTouch: false,       // leave native touch scrolling alone
  });
  window.__lenis = lenis;
  window.smoothTo = (top) => lenis.scrollTo(top, { duration: 1.5, easing: (t) => 1 - Math.pow(1 - t, 4) });
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
})();