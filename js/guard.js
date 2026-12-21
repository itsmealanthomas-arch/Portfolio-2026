/* Clickjacking guard: static hosting cannot send X-Frame-Options, so refuse to run inside someone else's frame. */
(function () {
  if (window.top === window.self) return;
  try { window.top.location.href = window.self.location.href; } catch (e) {}
  document.documentElement.style.display = "none";
})();
