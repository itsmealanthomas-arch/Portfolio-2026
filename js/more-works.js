(function(){
/* ══════════════════════════════════════════════════════════
   WORKS — 31 images
   ══════════════════════════════════════════════════════════ */
const WORKS = [
  { src:"assets/more-works/ADF%20Invitation%2004.jpg",                             name:"ADF Invitation",        cat:"Event Design"  },
  { src:"assets/more-works/Arav%2025%20call%20out-06.jpg",                         name:"Arav Call Out",         cat:"Campaign"      },
  { src:"assets/more-works/Badminton%20Tournament.png",                            name:"Badminton Tournament",  cat:"Sports Event"  },
  { src:"assets/more-works/Blood%20Donation.jpg",                                  name:"Blood Donation Drive",  cat:"Campaign"      },
  { src:"assets/more-works/Cricket%20Auction.jpg",                                 name:"Cricket Auction",       cat:"Sports Event"  },
  { src:"assets/more-works/Open%20House.jpg",                                      name:"Open House",            cat:"Event"         },
  { src:"assets/more-works/SMD.jpg",                                               name:"SMD",                   cat:"Campaign"      },
  { src:"assets/more-works/Womens%20Day.png",                                      name:"Women's Day",           cat:"Campaign"      },
  { src:"assets/more-works/Artboard%201.jpg",                                      name:"Happy New Year 2025",    cat:"Festive Greeting" },
  { src:"assets/more-works/2.jpg",                                                 name:"Merry Christmas",       cat:"Festive Greeting" },
  { src:"assets/more-works/3.jpg",                                                 name:"Boxing Day",            cat:"Festive Greeting" },
  { src:"assets/more-works/4.jpg",                                                 name:"Happy New Year 1 Jan",  cat:"Festive Greeting" },
  { src:"assets/more-works/5.jpg",                                                 name:"Valentine's Day",       cat:"Festive Greeting" },
  { src:"assets/more-works/6.jpg",                                                 name:"Happy Holi",            cat:"Festive Greeting" },
  { src:"assets/more-works/7.jpg",                                                 name:"Valentine's Cupid",     cat:"Festive Greeting" },
  { src:"assets/more-works/8.jpg",                                                 name:"Ramadan Kareem",        cat:"Festive Greeting" },
  { src:"assets/more-works/9.jpg",                                                 name:"St. Patrick's Day",     cat:"Festive Greeting" },
  { src:"assets/more-works/10.jpg",                                                name:"Women's Day March 8",   cat:"Festive Greeting" },
  { src:"assets/more-works/11.jpg",                                                name:"Republic Day",          cat:"Festive Greeting" },
  { src:"assets/more-works/12.jpg",                                                name:"Your New Home Realtor Ad", cat:"Real Estate Ad" },
  { src:"assets/more-works/13.jpg",                                                name:"Valentine's Rings",     cat:"Festive Greeting" },
  { src:"assets/more-works/Aarav%2026%20location.jpg",                             name:"Aarav 26 Location",     cat:"Event"         },
  { src:"assets/more-works/Appreciation.jpg",                                      name:"Appreciation",          cat:"Recognition"   },
  { src:"assets/more-works/Fireside%20Chat%20Tony.jpg",                            name:"Fireside Chat",         cat:"Event"         },
  { src:"assets/more-works/Flea%20Market.jpg",                                     name:"Flea Market",           cat:"Event"         },
  { src:"assets/more-works/Football%20Team.jpg",                                   name:"Football Team",         cat:"Sports"        },
  { src:"assets/more-works/Linked%20In%20Learning.jpg",                            name:"LinkedIn Learning",     cat:"Learning"      },
  { src:"assets/more-works/Move%20through%20october.jpg",                          name:"Move Through October",  cat:"Campaign"      },
  { src:"assets/more-works/Shaping%20What's%20Next_%20Lorne%20Offsite%202026.png", name:"Shaping What's Next",   cat:"Offsite"       },
  { src:"assets/more-works/Singapore%20Ofice%20Catch-up.jpg",                      name:"Singapore Catch-up",    cat:"Event"         },
  { src:"assets/more-works/The%20DBiz%20Band.jpg",                                 name:"The DBiz Band",         cat:"Culture"       },
];
const N = WORKS.length; // 31

/* ══════════════════════════════════════════════════════════
   CANVAS
   ══════════════════════════════════════════════════════════ */
const cv  = document.getElementById('mw-canvas');
const ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

/* ══════════════════════════════════════════════════════════
   IMAGE LOADING
   ─────────────────────────────────────────────────────────
   imgs[i] is NULL until the real image loads successfully.
   NEVER set a placeholder canvas — nothing is drawn for
   unloaded images. Failed images stay null and are skipped.
   ══════════════════════════════════════════════════════════ */
const imgs    = new Array(N).fill(null);  // null = not yet loaded / failed
const AR      = new Array(N).fill(1);     // aspect ratio, default 1 until known
const failed  = new Set();               // indices that failed to load
let   loadedCount = 0;

const loaderEl = document.getElementById('loader');

/* The gallery is ~9 MB and sits far down the page: it waits until Selected Works has its
   thumbnails (or the visitor gets close), so it never competes with them. */
let galleryStarted = false;
function loadGallery() {
  if (galleryStarted) return;
  galleryStarted = true;
  WORKS.forEach((w, i) => {
  const img = new Image();
  img.onload = () => {
    imgs[i] = img;
    AR[i]   = img.naturalWidth / img.naturalHeight;
    loadedCount++;
    // Invalidate any blur cache entries built before image loaded
    for (const k of [...blurCache.keys()]) {
      if (k.startsWith(i + '_')) blurCache.delete(k);
    }
    // Hide loader once first image is ready
    if (loadedCount === 1) loaderEl.style.opacity = '0';
    // Log progress every 5 loads
    if (loadedCount % 5 === 0 || loadedCount === N) {
      console.log(`[MW] loaded ${loadedCount}/${N}`);
    }
  };
  img.onerror = () => {
    failed.add(i);
    console.error('[MW] FAILED to load:', w.src);
  };
  // No crossOrigin — file:// protocol has no CORS headers
  // light copies (≈1500px, ~9 MB total instead of ~100 MB): far faster to decode and draw
  img.decoding = 'async';
  img.src = w.src.replace('more-works/', 'more-works-opt/').replace(/\.png$/i, '.jpg');
  });
}
window.addEventListener('thumbs-ready', loadGallery, { once: true });
setTimeout(loadGallery, 12000);
(function () {
  const wrap = document.getElementById('mw-scroll-wrapper');
  if (!wrap || !('IntersectionObserver' in window)) { loadGallery(); return; }
  new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) loadGallery(); },
    { rootMargin: '200% 0px' }).observe(wrap);
})();

/* ══════════════════════════════════════════════════════════
   DOF BLUR CACHE
   Only processes real loaded images (not null, not placeholders).
   Quantises blur into DOF_STEPS levels to cap cache entries.
   ══════════════════════════════════════════════════════════ */
const blurCache = new Map();
const MAX_BLUR  = 14;
const DOF_FAR   = 2200;
const DOF_STEPS = 8;
const BLUR_STEP = MAX_BLUR / DOF_STEPS;
// Max cache entries: 31 images × 8 blur levels = 248 max.
// Keep limit just above that so valid entries never get evicted mid-scroll.
const CACHE_LIMIT = 260;

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
function blurForDz(dz) {
  if (dz <= 0) return 0;
  return Math.pow(smoothstep(0, DOF_FAR, dz), 0.75) * MAX_BLUR;
}
function qBlurPx(px) {
  return Math.round(px / BLUR_STEP) * BLUR_STEP;
}

/**
 * Returns an offscreen canvas with the blurred image, or null if unavailable.
 * Guards: requires imgs[idx] to be a real loaded image (not null).
 */
function getBlurred(idx, blurPx) {
  if (blurPx < 0.4) return null;
  const src = imgs[idx];
  // Guard: only process real loaded HTMLImageElement
  if (!src || !(src instanceof HTMLImageElement) || !src.complete || !src.naturalWidth) return null;

  const qb  = qBlurPx(blurPx);
  const key = `${idx}_${qb}`;
  if (blurCache.has(key)) return blurCache.get(key);

  const CANON = 256;
  const ar    = AR[idx] || 1;
  const cw    = ar >= 1 ? CANON : Math.round(CANON * ar);
  const ch    = ar >= 1 ? Math.round(CANON / ar) : CANON;
  const pad   = Math.ceil(qb * 2);

  const oc  = document.createElement('canvas');
  oc.width  = cw + pad * 2;
  oc.height = ch + pad * 2;
  const oc2 = oc.getContext('2d');
  oc2.filter = `blur(${qb}px)`;
  oc2.drawImage(src, pad, pad, cw, ch);
  oc2.filter = 'none';

  blurCache.set(key, oc);
  // Evict oldest if over limit — but only after all images could be fully cached
  if (blurCache.size > CACHE_LIMIT) {
    blurCache.delete(blurCache.keys().next().value);
  }
  return oc;
}

/* Pre-build every blur level in idle time, so nothing is generated mid-scroll (that was the stutter). */
const idleCb = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 30));
let warmQueue = [], warmRunning = false;
function warmBlur() {
  warmQueue = [];
  for (let i = 0; i < N; i++) for (let k = 1; k <= DOF_STEPS; k++) warmQueue.push([i, k * BLUR_STEP]);
  if (!warmRunning) { warmRunning = true; idleCb(warmStep); }
}
function warmStep(deadline) {
  const t0 = performance.now();
  while (warmQueue.length && (performance.now() - t0) < 6) {
    const [i, px] = warmQueue.shift();
    if (imgs[i]) getBlurred(i, px);
    else if (!failed.has(i)) { warmQueue.push([i, px]); break; }   // not loaded yet: retry later
  }
  if (warmQueue.length) idleCb(warmStep); else warmRunning = false;
}
setTimeout(warmBlur, 1200);
window.addEventListener('load', () => setTimeout(warmBlur, 600));

/* ══════════════════════════════════════════════════════════
   SEEDED RNG — deterministic layout across page loads
   ══════════════════════════════════════════════════════════ */
function mkRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/* ══════════════════════════════════════════════════════════
   WORLD LAYOUT
   ─────────────────────────────────────────────────────────
   Two layers (matching the reference site):

   LANE items (31 works) — cluster tightly near the central
   viewing axis using a seeded uniform disk distribution.
   At focus distance (dz ≈ 0) they project near viewport centre.

   ATMOSPHERE items — a curated set of the same 31 images,
   each placed once at a unique position spread wide across
   the viewport. These are small, blurred, and decorative.
   They create visual depth without excessive repetition.
   ══════════════════════════════════════════════════════════ */
const Z_STEP = 300;  // depth gap between lane works (world px)
const FOCAL  = 800;  // focal length for perspective projection

// Lane spread — how far from centre axis each work can sit
// Values are fractions of half-viewport at dz=0 projection
const LANE_NX = 0.26;  // ±26% of half-width
const LANE_NY = 0.20;  // ±20% of half-height

// Atmosphere config
// Use each of the 31 images exactly once as an atmosphere item
// (some may appear twice total: once as lane item, once as atmosphere at different Z)
// Plus a small extra set for 50 total — giving ~1.6× duplication, well below 3×
const ATM_COUNT = 50;
const ATM_NX    = 0.88;  // atmosphere spread
const ATM_NY    = 0.75;

const rngAtm  = mkRng(0xBEEF17);

// Lane: deterministic left-right alternating placement.
// Even index → right side (+nx), odd index → left side (−nx).
// ny cycles through a small set of vertical offsets so images aren't
// all on the same horizontal plane — keeps depth and variety.
const NY_OFFSETS = [0, 0.35, -0.3, 0.6, -0.5, 0.2, -0.65];
const laneNorm = WORKS.map((_, i) => {
  const side = (i % 2 === 0) ? 1 : -1;         // +1 right, −1 left
  const nx   = side * LANE_NX * 0.75;           // 75% of max spread — centred, never at canvas edge
  const ny   = NY_OFFSETS[i % NY_OFFSETS.length] * LANE_NY;
  return { nx, ny };
});

// Atmosphere: 50 items placed across full Z range
// Each gets a unique index from the 31 works (cycling for items 32-50)
// and a wide-spread position that avoids a central dead-zone
const atmItems = Array.from({ length: ATM_COUNT }, (_, j) => {
  let nx, ny;
  // Keep trying until position is outside the central lane zone
  for (let attempt = 0; attempt < 10; attempt++) {
    const angle = rngAtm() * Math.PI * 2;
    const r     = Math.sqrt(0.25 + rngAtm() * 0.75); // avoid dead centre (r >= 0.5)
    nx = Math.cos(angle) * r * ATM_NX;
    ny = Math.sin(angle) * r * ATM_NY;
    // Reject if too close to viewport centre (would crowd the focus zone)
    if (Math.abs(nx) > 0.18 || Math.abs(ny) > 0.14) break;
  }
  return {
    nx, ny,
    // Distribute evenly across full Z depth, avoiding the very start
    z: (j / ATM_COUNT) * (N - 1) * Z_STEP + rngAtm() * Z_STEP * 0.8,
    imgIdx: j % N,
    // Sizes vary: smaller items are further from centre
    scale: 0.10 + rngAtm() * 0.18,
    x: 0, y: 0,
  };
});

// Lane world-space objects
const objects = WORKS.map((_, i) => ({
  idx: i,
  z:   i * Z_STEP,
  nx:  laneNorm[i].nx,
  ny:  laneNorm[i].ny,
  x:   0, y: 0,
}));

function buildLayout() {
  const hw = W * 0.5, hh = H * 0.5;
  for (let i = 0; i < N; i++) {
    objects[i].x = laneNorm[i].nx * hw;
    objects[i].y = laneNorm[i].ny * hh;
  }
  for (const a of atmItems) {
    a.x = a.nx * hw;
    a.y = a.ny * hh;
  }
}

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  // draw at the screen's own pixel density, so the artwork stays sharp on Retina displays
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width  = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width  = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  buildLayout();
  blurCache.clear(); // Clear cache: all sizes need recomputing
}
window.addEventListener('resize', resize);
resize();

/* ══════════════════════════════════════════════════════════
   CAMERA — time-based exponential physics
   Matches reference site (app.js):
     target  += deltaY * SPEED
     dist    += (target - dist) * (1 - exp(-dt * CHASE_RATE))
     flingV  *= exp(-dt * FLING_FRIC)
   ══════════════════════════════════════════════════════════ */
const SPEED      = 0.8;   // scroll sensitivity
const CHASE_RATE = 4.0;   // camera chase speed (1/s)
const FLING_FRIC = 3.5;   // touch fling friction (1/s)
const DT_CAP     = 0.05;  // max dt to prevent jump after tab switch

const Z_MIN = -400;
const Z_MAX = (N - 1) * Z_STEP - 60; // end with the last work still in focus (no empty tail before the footer)

let target = Z_MIN;
let dist   = Z_MIN;
let flingV = 0;

// Scroll-driven input — maps page scroll within #mw-scroll-wrapper to gallery target.
// The wrapper is 100vh + MW_SCROLL_PX tall; sticky section stays pinned.
// When scroll is inside the wrapper, we drive target from scroll progress.
// Before/after wrapper: target stays at Z_MIN/Z_MAX so gallery freezes at start/end.
// Reference feel (vadimcarazan.com): the camera moves SPEED (0.55) world units per scrolled pixel.
const MW_SCROLL_PX = Math.round((Z_MAX - Z_MIN) / SPEED); // scroll travel (px) to traverse full gallery
(function() {
  const wrapper = document.getElementById('mw-scroll-wrapper');
  if (!wrapper) return;
  wrapper.style.height = `calc(100vh + ${MW_SCROLL_PX}px)`;   // keep the scroll space in sync with the travel

  function updateMWFromScroll() {
    const wrapperTop    = wrapper.getBoundingClientRect().top + window.scrollY;
    const scrollIntoWrapper = window.scrollY - wrapperTop;
    // scrollIntoWrapper: <0 = above wrapper, 0..MW_SCROLL_PX = inside, >MW_SCROLL_PX = past
    const t = scrollIntoWrapper / MW_SCROLL_PX; // 0 → 1
    if (t <= 0) {
      target = Z_MIN;
    } else if (t >= 1) {
      target = Z_MAX;
    } else {
      target = Z_MIN + t * (Z_MAX - Z_MIN);
    }
    // dist is eased + snapped to each work in render()
  }

  window.addEventListener('scroll', updateMWFromScroll, { passive: true });
  window.addEventListener('nav-jump', () => { updateMWFromScroll(); dist = target; });   // menu jump: snap the camera, no flight through the gallery
  // Run once at load in case page is already scrolled
  updateMWFromScroll();
})();

// Touch: handled by native scroll → scroll event → updateMWFromScroll().
// No separate touch listeners needed for the gallery in scroll-driven mode.

/* ══════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════ */
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;

/* ══════════════════════════════════════════════════════════
   PROJECT 3D → 2D
   ══════════════════════════════════════════════════════════ */
const CAM_NEAR = -120;
const CAM_FAR  = 6500;

function project(wx, wy, wz) {
  const dz = wz - dist;
  if (dz <= CAM_NEAR || dz > CAM_FAR) return null;
  const sc = FOCAL / (FOCAL + dz);
  return { sx: W * 0.5 + wx * sc, sy: H * 0.5 + wy * sc, sc, dz };
}

/* ══════════════════════════════════════════════════════════
   DRAW SHARP — contain within maxW×maxH, preserve aspect ratio
   Only draws if src is a loaded HTMLImageElement.
   ══════════════════════════════════════════════════════════ */
function drawSharp(src, cx, cy, maxW, maxH, alpha) {
  if (!src || !(src instanceof HTMLImageElement) || !src.naturalWidth) return;
  if (alpha < 0.005) return;
  const ar = src.naturalWidth / src.naturalHeight;
  let dw, dh;
  if (ar > maxW / maxH) { dw = maxW; dh = maxW / ar; }
  else                  { dh = maxH; dw = maxH * ar;  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(src, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
  ctx.globalAlpha = 1;
}

/* ══════════════════════════════════════════════════════════
   DRAW BLURRED — via offscreen canvas cache
   Falls back to sharp draw if blur canvas unavailable.
   Never draws if image not loaded.
   ══════════════════════════════════════════════════════════ */
function drawBlurred(idx, cx, cy, maxW, maxH, blurPx, alpha) {
  if (alpha < 0.005) return;
  const src = imgs[idx];
  if (!src || !(src instanceof HTMLImageElement) || !src.naturalWidth) return;

  const oc = getBlurred(idx, blurPx);
  if (!oc) {
    // No blur canvas (blur < threshold or not yet cached) — draw sharp
    drawSharp(src, cx, cy, maxW, maxH, alpha);
    return;
  }

  const ar        = AR[idx] || 1;
  const qb        = qBlurPx(blurPx);
  const pad       = Math.ceil(qb * 2);
  const CANON     = 256;
  const cw        = ar >= 1 ? CANON : Math.round(CANON * ar);
  let dw, dh;
  if (ar > maxW / maxH) { dw = maxW; dh = maxW / ar; }
  else                  { dh = maxH; dw = maxH * ar;  }
  const sc        = dw / cw;
  const padScaled = pad * sc;

  ctx.globalAlpha = alpha;
  ctx.drawImage(
    oc,
    cx - dw * 0.5 - padScaled,
    cy - dh * 0.5 - padScaled,
    oc.width * sc,
    oc.height * sc
  );
  ctx.globalAlpha = 1;
}

/* ══════════════════════════════════════════════════════════
   RENDER LOOP
   ══════════════════════════════════════════════════════════ */
const HERO_W_FRAC = 0.40;  // focus item: fraction of viewport W
const HERO_H_FRAC = 0.52;  // focus item: fraction of viewport H
const FOCUS_BOOST = 1.15;  // size multiplier for the focus artwork

let currentIdx = 0;
let lastT      = performance.now();

/* Only draw while the gallery is on (or near) the screen */
let mwActive = false;
(function () {
  const wrap = document.getElementById('mw-scroll-wrapper');
  if (!wrap || !('IntersectionObserver' in window)) { mwActive = true; return; }
  new IntersectionObserver((es) => { mwActive = es[es.length - 1].isIntersecting; },
    { rootMargin: '150px 0px 150px 0px' }).observe(wrap);
})();

/* Hover tilt: the focused design leans toward the cursor (smoothed pseudo-3D, drawn as perspective strips) */
const TILT_MAX = 9 * Math.PI / 180;   // max lean, radians
const TILT_PERSP = 1100;              // perspective distance, px
let focusHit = null;   // screen rectangle of the focused work (for click-to-open)
let mouseX = -9999, mouseY = -9999, tiltX = 0, tiltY = 0, tiltOn = 0;
window.addEventListener('mousemove', (e) => {
  const r = cv.getBoundingClientRect();
  mouseX = e.clientX - r.left; mouseY = e.clientY - r.top;
}, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { mouseX = mouseY = -9999; });

function drawTilted(src, cx, cy, dw, dh, ry, rx, alpha) {
  // project a point of the flat design (px offset from its centre) after rotating by ry (around Y) and rx (around X)
  const cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx);
  const P = (x, y) => {
    const x1 = x * cosY, z1 = -x * sinY;               // rotate around Y
    const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;   // rotate around X
    const k = TILT_PERSP / (TILT_PERSP + z2);
    return [cx + x1 * k, cy + y2 * k];
  };
  const STRIPS = 28, nw = src.naturalWidth, nh = src.naturalHeight, sw = nw / STRIPS;
  // bounding box of the projected design, with a little margin
  const cs = [P(-dw / 2, -dh / 2), P(dw / 2, -dh / 2), P(-dw / 2, dh / 2), P(dw / 2, dh / 2)];
  const bx = Math.floor(Math.min(...cs.map(c => c[0]))) - 4, by = Math.floor(Math.min(...cs.map(c => c[1]))) - 4;
  const bw = Math.ceil(Math.max(...cs.map(c => c[0]))) - bx + 4, bh = Math.ceil(Math.max(...cs.map(c => c[1]))) - by + 4;
  // strips are drawn fully opaque onto a temporary canvas (so overlaps can never show as lines),
  // then that canvas is placed on screen with the real opacity
  if (!drawTilted.tc) { drawTilted.tc = document.createElement("canvas"); drawTilted.tg = drawTilted.tc.getContext("2d"); }
  const tc = drawTilted.tc, tg = drawTilted.tg;
  const pw = Math.round(bw * DPR), ph = Math.round(bh * DPR);
  if (tc.width !== pw || tc.height !== ph) { tc.width = pw; tc.height = ph; } else { tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, pw, ph); }
  tg.imageSmoothingQuality = "high";
  const over = Math.max(2, sw * 0.3);   // generous overlap between neighbouring strips
  for (let s = 0; s < STRIPS; s++) {
    const xa = -dw / 2 + (dw * s) / STRIPS, xb = -dw / 2 + (dw * (s + 1)) / STRIPS;
    const tl = P(xa, -dh / 2), tr = P(xb, -dh / 2), bl = P(xa, dh / 2);
    // affine map of this strip: source (0..sw, 0..nh) -> screen parallelogram
    tg.setTransform(DPR * (tr[0] - tl[0]) / sw, DPR * (tr[1] - tl[1]) / sw, DPR * (bl[0] - tl[0]) / nh, DPR * (bl[1] - tl[1]) / nh, DPR * (tl[0] - bx), DPR * (tl[1] - by));
    const w = Math.min(sw + over, nw - s * sw);
    tg.drawImage(src, s * sw, 0, w, nh, 0, 0, w, nh);
  }
  tg.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(tc, bx, by, tc.width / DPR, tc.height / DPR);
  ctx.globalAlpha = 1;
}

// DOM refs
const labelEl   = document.getElementById('label');
const counterEl = document.getElementById('counter');
const hintEl    = document.getElementById('hint');
const backEl    = document.getElementById('back');
const lnumEl    = document.getElementById('lnum');
const lcatEl    = document.getElementById('lcat');
const ltitleEl  = document.getElementById('ltitle');

function render(now) {
  requestAnimationFrame(render);

  /* ── dt: capped to prevent jumps after tab inactivity ── */
  const dt = Math.min((now - lastT) * 0.001, DT_CAP);
  lastT = now;
  if (!mwActive) { focusHit = null; return; }   // gallery is far off screen: draw nothing (keeps the banner's 3D scene smooth)
  focusHit = null;

  /* ── Touch fling: exponential decay each frame ────────── */
  if (Math.abs(flingV) > 0.5) {
    flingV *= Math.exp(-dt * FLING_FRIC);
    target  = Math.max(Z_MIN, Math.min(Z_MAX, target + flingV * dt));
  } else {
    flingV = 0;
  }

  /* ── Camera exponential chase ─────────────────────────── */
  const chaseK = 1 - Math.exp(-dt * CHASE_RATE);
  const goal = target;   // no snapping: the camera just eases smoothly toward the scroll position
  dist += (goal - dist) * (1 - Math.exp(-dt * 7));   // Lenis already smooths the scroll, so a lighter chase here avoids a laggy, mushy feel
  if (Math.abs(goal - dist) < 0.05) dist = goal;

  /* ── Focus item: nearest lane object ahead of camera ─── */
  let bestDz = Infinity, bestIdx = 0;
  for (let i = 0; i < N; i++) {
    const dz = objects[i].z - dist;
    if (dz > CAM_NEAR && dz < bestDz) {
      bestDz = dz;
      bestIdx = i;
    }
  }
  currentIdx = bestIdx;

  /* ── Clear ─────────────────────────────────────────────── */
  ctx.fillStyle = '#FCF4EA';
  ctx.fillRect(0, 0, W, H);

  /* ── Project focused item once (for atmosphere keep-out) */
  const focP = project(objects[currentIdx].x, objects[currentIdx].y, objects[currentIdx].z);
  const focSX = focP ? focP.sx : W * 0.5;
  const focSY = focP ? focP.sy : H * 0.5;
  const keepOutSq = 70 * 70; // atmosphere clear radius around focus (px²)

  /* ── Hero sizing ──────────────────────────────────────── */
  // phones and tablets: the focused design takes a much bigger share of the width (desktop keeps 0.40)
  const HERO_W = W * (W <= 600 ? 0.60 : W <= 1024 ? 0.52 : HERO_W_FRAC);
  const HERO_H = H * HERO_H_FRAC;

  /* ══ Collect + sort back-to-front ════════════════════════ */
  const drawList = [];

  // Lane items
  for (let i = 0; i < N; i++) {
    const p = project(objects[i].x, objects[i].y, objects[i].z);
    if (!p) continue;
    // Skip if image not loaded yet (and not failed — just not ready)
    if (!imgs[i]) continue;
    drawList.push({ type: 'lane', i, p });
  }

  // Atmosphere items
  for (let j = 0; j < ATM_COUNT; j++) {
    const a = atmItems[j];
    if (!imgs[a.imgIdx]) continue; // skip unloaded
    const p = project(a.x, a.y, a.z);
    if (!p) continue;
    // Keep-out: skip if too near focus item on screen
    const dx = p.sx - focSX, dy = p.sy - focSY;
    if (dx * dx + dy * dy < keepOutSq) continue;
    drawList.push({ type: 'atm', j, p, scale: a.scale, imgIdx: a.imgIdx });
  }

  // Painter's algorithm: back-to-front (larger dz = further = draw first)
  drawList.sort((a, b) => b.p.dz - a.p.dz);

  /* ══ Draw ════════════════════════════════════════════════ */
  for (const d of drawList) {
    if (d.type === 'atm') {
      /* ── Atmosphere thumbnail ─────────────────────────── */
      const { sx, sy, sc, dz } = d.p;
      const baseW = HERO_W * d.scale;
      const baseH = HERO_H * d.scale;
      const atmW  = baseW * sc;
      const atmH  = baseH * sc;
      if (atmW < 6) continue; // too small to see — skip

      // Fade: appear from far, fade before camera near-clip
      const farFade  = clamp((CAM_FAR - dz) / 1600, 0, 1);
      const nearFade = clamp((dz - CAM_NEAR) / 180, 0, 1);
      const alpha    = farFade * nearFade * 0.60;
      if (alpha < 0.01) continue;

      const blurPx = blurForDz(dz) * 0.65 + 1.5; // atmosphere: extra blur
      drawBlurred(d.imgIdx, sx, sy, atmW, atmH, blurPx, alpha);

    } else {
      /* ── Lane artwork ─────────────────────────────────── */
      const { sx, sy, sc, dz } = d.p;
      // focus weight is continuous (1 when the work sits at the camera, 0 one step away),
      // so sharpness, size and opacity blend smoothly instead of popping when focus changes
      const fw0 = clamp(1 - Math.max(dz, 0) / Z_STEP, 0, 1);
      const fw  = fw0 * fw0 * (3 - 2 * fw0);

      const boost = 1 + (FOCUS_BOOST - 1) * fw;
      const imgW = HERO_W * sc * boost;
      const imgH = HERO_H * sc * boost;
      if (imgW < 10) continue; // too small — skip

      const farFade  = clamp((CAM_FAR - dz) / 2000, 0, 1);
      const nearFade = clamp((dz - CAM_NEAR) / 180, 0, 1);
      const alpha    = farFade * nearFade * (0.75 + 0.25 * fw);
      if (alpha < 0.01) continue;

      if (fw < 0.999) drawBlurred(d.i, sx, sy, imgW, imgH, blurForDz(dz), alpha * (1 - fw));
      if (fw > 0.001) {
        const ar = AR[d.i] || 1;
        let fwid, fh;
        if (ar > imgW / imgH) { fwid = imgW; fh = imgW / ar; }
        else                  { fh = imgH; fwid = imgH * ar; }

        // hover tilt on the focused design only: eases in toward the cursor, eases back out when it leaves
        let wantX = 0, wantY = 0, hover = 0;
        if (d.i === currentIdx && fw > 0.5) {
          const ox = (mouseX - sx) / (fwid * 0.5), oy = (mouseY - sy) / (fh * 0.5);
          if (Math.abs(ox) <= 1 && Math.abs(oy) <= 1) { hover = 1; wantY = ox * TILT_MAX; wantX = -oy * TILT_MAX; }
        }
        const kk = 1 - Math.exp(-dt * 9);
        tiltY += (wantY - tiltY) * kk; tiltX += (wantX - tiltX) * kk; tiltOn += (hover - tiltOn) * kk;

        if (d.i === currentIdx) focusHit = { i: d.i, fw, x: sx - fwid * 0.5, y: sy - fh * 0.5, w: fwid, h: fh };
        const a = alpha * (fw > 0.999 ? 1 : fw);
        if (d.i === currentIdx && (tiltOn > 0.01 || Math.abs(tiltX) + Math.abs(tiltY) > 0.002) && imgs[d.i]) {
          drawTilted(imgs[d.i], sx, sy, fwid, fh, tiltY, tiltX, a);
        } else {
          drawSharp(imgs[d.i], sx, sy, imgW, imgH, a);
          ctx.globalAlpha = alpha * fw * 0.10;
          ctx.strokeStyle = '#1a1410';
          ctx.lineWidth   = 1.5;
          ctx.strokeRect(sx - fwid * 0.5, sy - fh * 0.5, fwid, fh);
          ctx.globalAlpha = 1;
        }
      }
    }
  }
  /* ── UI updates ──────────────────────────────────────────*/
  const progress = clamp((dist - Z_MIN) / (Z_MAX - Z_MIN), 0, 1);
  const hasStarted = dist > Z_MIN + 80;

  if (hasStarted && loadedCount > 0) {
    const w = WORKS[currentIdx];
    lnumEl.textContent      = String(currentIdx + 1).padStart(2, '0');
    lcatEl.textContent      = w.cat;
    ltitleEl.textContent    = w.name;
    labelEl.style.opacity   = '1';
    counterEl.textContent   = `${currentIdx + 1} / ${N} works`;
    counterEl.style.opacity = '1';
    hintEl.style.opacity    = progress < 0.04 ? '1' : '0';
    if (backEl) { if (progress > 0.9) backEl.classList.add('vis'); else backEl.classList.remove('vis'); }
  } else {
    labelEl.style.opacity   = '0';
    counterEl.style.opacity = '0';
    hintEl.style.opacity    = '1';
    if (backEl) backEl.classList.remove('vis');
  }
}

requestAnimationFrame(render);


/* ══════════════════════════════════════════════════════════
   SLIDER VIEWER — click the focused work to open it full screen.
   Three works are shown: the current one large in the middle, its neighbours smaller on each side
   (click one, or use the glass ← → buttons / arrow keys / swipe, to move). × or Esc closes and returns
   to the scroll gallery, parked on the work that was last viewed.
   ══════════════════════════════════════════════════════════ */
(function () {
  const optSrc = (w) => w.src.replace('more-works/', 'more-works-opt/').replace(/\.png$/i, '.jpg');
  const ARROW = (d) => '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const root = document.createElement('div');
  root.id = 'mw-viewer'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'More Works viewer');
  root.innerHTML =
    '<div class="mwv-stage"></div>' +
    '<button type="button" class="mwv-btn mwv-prev" aria-label="Previous work">' + ARROW('M15 5l-7 7 7 7') + '</button>' +
    '<button type="button" class="mwv-btn mwv-next" aria-label="Next work">' + ARROW('M9 5l7 7-7 7') + '</button>' +
    '<button type="button" class="mwv-btn mwv-close" aria-label="Close viewer">' + ARROW('M6 6l12 12M18 6L6 18') + '</button>' +
    '<div class="mwv-cap"><span class="mwv-num"></span><span class="mwv-meta"><span class="mwv-cat"></span><span class="mwv-title"></span></span></div>';
  document.body.appendChild(root);
  const stage = root.querySelector('.mwv-stage'), numEl = root.querySelector('.mwv-num'),
        catEl = root.querySelector('.mwv-cat'), titleEl = root.querySelector('.mwv-title'),
        closeBtn = root.querySelector('.mwv-close');
  const slides = new Map();                      // work index -> slide element (only the ones near the current one)
  let cur = 0, startIdx = 0, isOpen = false, lastFocus = null, token = 0;

  const diff = (i) => { let d = ((i - cur) % N + N) % N; if (d > N / 2) d -= N; return d; };   // signed distance from the current work
  function makeSlide(i) {
    const el = document.createElement('div'); el.className = 'mwv-slide';
    const im = new Image(); im.alt = WORKS[i].name; im.draggable = false; im.src = optSrc(WORKS[i]);
    el.appendChild(im);
    el.addEventListener('click', (e) => { const d = diff(i); if (d !== 0) { e.stopPropagation(); show(cur + d); } });
    el.style.transition = 'none'; stage.appendChild(el); slides.set(i, el);
    return el;
  }
  function layout() {
    const fresh = [];
    for (let k = -2; k <= 2; k++) { const i = (cur + k + N) % N; if (!slides.has(i)) fresh.push(makeSlide(i)); }
    slides.forEach((el, i) => {
      const d = diff(i), a = Math.abs(d);
      if (a > 2) { el.remove(); slides.delete(i); return; }
      el.style.transform = 'translateX(calc(-50% + ' + d + ' * var(--mwv-step))) scale(' + (d === 0 ? 1 : 0.62) + ')';
      el.style.opacity = d === 0 ? '1' : a === 1 ? '0.5' : '0';
      el.style.zIndex = String(3 - a);
      el.style.pointerEvents = a <= 1 ? 'auto' : 'none';
      el.setAttribute('aria-hidden', a > 1 ? 'true' : 'false');
      if (d !== 0 && a === 1) { el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Show ' + WORKS[i].name); }
      else { el.removeAttribute('role'); el.removeAttribute('aria-label'); }
    });
    void stage.offsetWidth;                      // new slides start in place, then animate from the next change on
    fresh.forEach((el) => { el.style.transition = ''; });
  }
  // phones: the ← → buttons sit right under the current image, so work out where that image ends
  function placeControls() {
    const s = slides.get(cur), im = s && s.firstChild;
    if (!im) return;
    const go = () => {
      const nw = im.naturalWidth, nh = im.naturalHeight; if (!nw) return;
      const bw = s.offsetWidth, bh = s.offsetHeight, h = Math.min(bh, bw * nh / nw, nh);
      root.style.setProperty('--mwv-b', (s.offsetTop + (bh + h) / 2) + 'px');
    };
    if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
  }
  window.addEventListener('resize', () => { if (isOpen) placeControls(); });
  function show(i) {
    cur = (i + N) % N; const t = ++token, w = WORKS[cur];
    numEl.textContent = String(cur + 1).padStart(2, '0') + ' / ' + N;
    catEl.textContent = w.cat; titleEl.textContent = w.name;
    layout(); placeControls();
    const full = new Image();                    // the centre work swaps its light copy for the full-resolution original
    full.onload = () => { if (t !== token) return; const s = slides.get(cur); if (s && s.firstChild) s.firstChild.src = full.src; };
    full.src = w.src;
  }
  function open(i) {
    if (isOpen) return;
    isOpen = true; startIdx = i; lastFocus = document.activeElement;
    root.hidden = false; document.body.classList.add('mwv-open'); show(i);
    requestAnimationFrame(() => root.classList.add('open'));
    if (window.__lenis && window.__lenis.stop) window.__lenis.stop();
    closeBtn.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; root.classList.remove('open'); document.body.classList.remove('mwv-open');
    setTimeout(() => { if (!isOpen) { root.hidden = true; stage.textContent = ''; slides.clear(); } }, 280);
    if (window.__lenis && window.__lenis.start) window.__lenis.start();
    if (cur !== startIdx) {                      // park the gallery on the work that was last viewed
      const wrap = document.getElementById('mw-scroll-wrapper');
      const y = wrap.getBoundingClientRect().top + window.scrollY + ((objects[cur].z - Z_MIN) / (Z_MAX - Z_MIN)) * MW_SCROLL_PX;
      if (window.__lenis && window.__lenis.scrollTo) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      window.dispatchEvent(new Event('nav-jump'));
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  root.querySelector('.mwv-prev').addEventListener('click', () => show(cur - 1));
  root.querySelector('.mwv-next').addEventListener('click', () => show(cur + 1));
  closeBtn.addEventListener('click', close);
  root.addEventListener('click', (e) => { if (e.target === root || e.target === stage) close(); });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
  });
  let sx = null;                                 // swipe on touch screens
  root.addEventListener('touchstart', (e) => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  root.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // click the focused work (the one sharp, centred design) to open the viewer
  const inSection = (t) => t && t.closest && t.closest('#more-works-section');
  function hit(e) {
    if (!focusHit || focusHit.fw < 0.6 || !imgs[focusHit.i]) return false;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return x >= focusHit.x && x <= focusHit.x + focusHit.w && y >= focusHit.y && y <= focusHit.y + focusHit.h;
  }
  document.addEventListener('click', (e) => {
    if (isOpen || !inSection(e.target) || e.target.closest('button, a')) return;
    if (hit(e)) open(focusHit.i);
  });
  // the site's custom cursor grows over anything clickable: tell it when the pointer is over the focused work
  window.addEventListener('mousemove', (e) => { cv.classList.toggle('mw-clickable', !isOpen && inSection(e.target) && hit(e)); }, { passive: true });
})();

/* ══════════════════════════════════════════════════════════
   DIAGNOSTIC — log any failed images after 8 seconds
   ══════════════════════════════════════════════════════════ */
setTimeout(() => {
  if (failed.size > 0) {
    console.error('[MW] Failed images:', [...failed].map(i => WORKS[i].src));
  } else {
    console.log(`[MW] All ${loadedCount}/${N} images loaded successfully.`);
  }
  console.log(`[MW] Blur cache size: ${blurCache.size} entries`);
}, 8000);
})();