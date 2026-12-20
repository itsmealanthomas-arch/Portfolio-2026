/* "Know More" → full-screen bio panel (About Me) */
(function () {
  const panel = document.getElementById("bio");
  if (!panel) return;
  const sheet = panel.querySelector(".bio__sheet");
  let lastFocus = null;

  // Phones: no "Know more" step. The inner page sits right under the About Me heading
  // (a copy of the panel, so there is only one place to edit; the block is hidden on larger screens).
  const inlineHost = document.getElementById("aboutMobileStatic");
  if (inlineHost) {
    const inline = document.createElement("div");
    inline.className = "bio-inline";
    [...sheet.children].forEach((n) => inline.appendChild(n.cloneNode(true)));
    inline.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    inline.querySelector(".bio__links")?.closest(".bio__row").remove();   // no Contact row on phones
    inlineHost.replaceChildren(inline);
  }

  function open(e) {
    if (e) e.preventDefault();
    lastFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("bio-open");
    if (window.__lenis && window.__lenis.stop) window.__lenis.stop();
    sheet.scrollTop = 0;
    setTimeout(() => panel.querySelector(".bio__close").focus({ preventScroll: true }), 50);
  }
  function close() {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("bio-open");
    if (window.__lenis && window.__lenis.start) window.__lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".know-more-btn, .about-mobile-btn")) open(e);
  });
  panel.querySelector(".bio__close").addEventListener("click", close);
  panel.addEventListener("click", (e) => { if (e.target === panel) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("is-open")) close(); });
})();