/* Shared text effect: letters scramble then lock in left-to-right.
   Used on section titles (when they enter) and on hover of nav links / buttons. */
(function () {
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#/_<>*+";
  const running = new WeakMap();
  function scramble(el, text, duration) {
    text = text != null ? text : el.dataset.fxText || el.textContent;
    el.dataset.fxText = text;
    duration = duration || 520;
    const prev = running.get(el);
    if (prev) cancelAnimationFrame(prev);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const reveal = Math.floor(t * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        out += i < reveal || /[\s.,↑→↗\-&]/.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (t < 1) running.set(el, requestAnimationFrame(step));
      else { el.textContent = text; running.delete(el); }
    };
    running.set(el, requestAnimationFrame(step));
  }
  window.TextFx = { scramble };

  // hover: plain-text links and buttons
  const HOVER = ".nav__menu-link, .know-more-btn .km-text, .about-mobile-btn .km-text, .back-to-top, #back, .footer-social-links a, .footer-contact-value, .hud-about__more, .bio__close span, .bio__links a";
  function bind(el) {
    if (el.__fx || ![...el.childNodes].every((n) => n.nodeType === 3)) return;
    el.__fx = true;
    el.dataset.fxText = el.textContent;
    const trig = el.closest("button, a") || el;
    trig.addEventListener("mouseenter", () => scramble(el, el.dataset.fxText, 380));
    trig.addEventListener("focus", () => scramble(el, el.dataset.fxText, 380));
  }
  document.querySelectorAll(HOVER).forEach(bind);
})();