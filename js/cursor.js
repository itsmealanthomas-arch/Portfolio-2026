/* Custom cursor: a small dot that glides after the pointer and leaves a short glowing
   trail. Grows over clickables, hides under the "See the work" badge and native controls.
   Orange on light pages, white on the orange banner and footer. */
(function () {
  if (matchMedia("(hover: none), (pointer: coarse)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const css = document.createElement("style");
  css.textContent = `
    html.has-cursor, html.has-cursor * { cursor: none !important; }
    html.has-cursor video[controls], html.has-cursor video[controls] *, html.has-cursor iframe,
    html.has-cursor input, html.has-cursor textarea, html.has-cursor select { cursor: auto !important; }
    .cur, .cur-trail { position: fixed; left: 0; top: 0; pointer-events: none; opacity: 0; transition: opacity .25s ease; }
    .cur { z-index: 100001; will-change: transform; }
    .cur-trail { z-index: 100000; width: 100vw; height: 100vh; }
    .cur.is-vis, .cur-trail.is-vis { opacity: 1; }
    .cur i { display: block; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: #f34213;
      transition: transform .3s cubic-bezier(.16,1,.3,1), background-color .25s; }
    .cur.on-orange i { background: #fff; }
    .cur.is-link i { transform: scale(2.4); background: rgba(243,66,19,.55); }
    .cur.is-link.on-orange i { background: rgba(255,255,255,.65); }
    .cur.is-down i { transform: scale(.7); }
    body.mwv-open .cur i { background: #fff; }
    body.mwv-open .cur.is-link i { background: rgba(255,255,255,.55); }
    .cur.is-link.is-down i { transform: scale(1.8); }
    .cur.is-hidden, .cur-trail.is-hidden { opacity: 0 !important; }
    /* tablet and phone widths: no custom cursor at all */
    @media (max-width: 1024px) { .cur, .cur-trail { display: none !important; } html.has-cursor, html.has-cursor * { cursor: auto !important; } html.has-cursor a, html.has-cursor button, html.has-cursor [role='button'], html.has-cursor [role='link'] { cursor: pointer !important; } }
  `;
  document.head.appendChild(css);

  const trail = document.createElement("canvas");
  trail.className = "cur-trail"; trail.setAttribute("aria-hidden", "true");
  document.body.appendChild(trail);
  const ctx = trail.getContext("2d");
  const dot = document.createElement("div");
  dot.className = "cur"; dot.innerHTML = "<i></i>"; dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);

  let W = 0, H = 0;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    trail.width = W * d; trail.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener("resize", size); size();

  const LINK = "a[href], button, [role='button'], [role='link'], [role='menuitem'], summary, .dot, label[for], canvas.mw-clickable, .mwv-slide[role='button']";
  const NATIVE = "video[controls], iframe, input, textarea, select";
  const LIFE = 260, WIDTH = 9;           // trail: how long a point lasts (ms), thickest part (px)
  const banner = document.getElementById("hero");
  let x = -100, y = -100, cx = x, cy = y, raf = 0, seen = false, last = 0, points = [], orange = false, target = null;

  function colour() {
    orange = (!!banner && scrollY < innerHeight * 0.7) ||
             !!(target && target.closest && target.closest("#portfolioFooter"));
    dot.classList.toggle("on-orange", orange);
  }
  addEventListener("scroll", colour, { passive: true });

  /* one tapered ribbon from the oldest point (thin) to the dot (thick), with a soft glow */
  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    points = points.filter(p => now - p.t < LIFE);
    const n = points.length;
    if (n < 3) return;
    const left = [], right = [];
    for (let i = 0; i < n; i++) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], p = points[i];
      let nx = a.y - b.y, ny = b.x - a.x;
      const len = Math.hypot(nx, ny) || 1;
      const w = (WIDTH / 2) * Math.max(0, 1 - (now - p.t) / LIFE);
      nx = nx / len * w; ny = ny / len * w;
      left.push([p.x + nx, p.y + ny]); right.push([p.x - nx, p.y - ny]);
    }
    const tint = orange ? "255,255,255" : "243,66,19";
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    ctx.shadowColor = `rgba(${tint},.75)`; ctx.shadowBlur = 24;
    ctx.fillStyle = `rgba(${tint},.9)`;
    ctx.fill();
  }

  function frame(now) {
    const k = 1 - Math.pow(1 - 0.32, Math.min(64, now - (last || now - 16)) / 16.7);   // same glide at any refresh rate
    last = now;
    cx += (x - cx) * k; cy += (y - cy) * k;
    dot.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    const moving = Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1;
    const tail = points[points.length - 1];
    if (!tail || Math.hypot(cx - tail.x, cy - tail.y) > 0.8) points.push({ x: cx, y: cy, t: now });
    draw(now);
    raf = (moving || points.length > 2) ? requestAnimationFrame(frame) : 0;
    if (!raf) { last = 0; points = []; }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function state(t) {
    const native = t.closest && t.closest(NATIVE);
    const badge = document.querySelector(".cursor-badge.is-on");
    const hide = !!(native || badge);
    dot.classList.toggle("is-hidden", hide); trail.classList.toggle("is-hidden", hide);
    dot.classList.toggle("is-link", !hide && !!(t.closest && t.closest(LINK)));
    target = t; colour();
  }

  // The system cursor is hidden from the start (so it never flashes), and ours appears the
  // moment the browser reports any pointer position: move, hover, press, scroll-wheel.
  document.documentElement.classList.add("has-cursor");
  function show() {
    seen = true; cx = x; cy = y; points = [];
    dot.classList.add("is-vis"); trail.classList.add("is-vis");
    dot.style.transform = `translate3d(${x}px,${y}px,0)`;
    colour();
  }
  function track(e) {
    if (e.clientX == null || (e.clientX === 0 && e.clientY === 0 && !e.isTrusted)) return;
    x = e.clientX; y = e.clientY;
    if (!seen) show();
    state(e.target); kick();
  }
  ["mousemove", "pointermove", "mouseover", "pointerover", "mouseenter", "pointerenter", "wheel"].forEach(n =>
    addEventListener(n, track, { passive: true, capture: true }));
  document.addEventListener("mouseenter", track, { passive: true });
  addEventListener("mousedown", track, { passive: true, capture: true });
  addEventListener("mousedown", () => dot.classList.add("is-down"));
  addEventListener("mouseup", () => dot.classList.remove("is-down"));
  document.documentElement.addEventListener("mouseleave", () => { dot.classList.remove("is-vis"); trail.classList.remove("is-vis"); seen = false; forget(); });

  // A page that has just loaded or been refreshed gets no mouse position until the
  // mouse moves, so carry the last one over and draw the cursor straight away.
  const KEY = "cursor-pos";
  function forget() { try { sessionStorage.removeItem(KEY); } catch (e) {} }
  addEventListener("pagehide", () => {
    if (seen) try { sessionStorage.setItem(KEY, JSON.stringify([x, y])); } catch (e) {}
  });
  try {
    const p = JSON.parse(sessionStorage.getItem(KEY));
    if (p) { x = p[0]; y = p[1]; show(); }
  } catch (e) {}
})();
