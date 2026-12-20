/* Banner: soft light that follows the cursor. Pure overlay (pointer-events:none) — it never
   touches the name letters or their hover animation. */
(function () {
  const hero = document.getElementById("hero");
  const light = document.querySelector(".hero__light");
  if (!hero || !light) return;
  if (matchMedia("(hover: none), (prefers-reduced-motion: reduce)").matches) { light.remove(); return; }

  let tx = innerWidth * 0.5, ty = innerHeight * 0.4, x = tx, y = ty, a = 0, ta = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.12; y += (ty - y) * 0.12; a += (ta - a) * 0.08;
    light.style.setProperty("--lx", x.toFixed(1) + "px");
    light.style.setProperty("--ly", y.toFixed(1) + "px");
    light.style.opacity = a.toFixed(3);
    raf = (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 || Math.abs(ta - a) > 0.003) ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  window.addEventListener("mousemove", (e) => {
    // only while the banner is still the visible frame
    const live = scrollY < innerHeight * 0.6;
    tx = e.clientX; ty = e.clientY; ta = live ? 1 : 0; kick();
  }, { passive: true });
  document.addEventListener("mouseleave", () => { ta = 0; kick(); });
})();