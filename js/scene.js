/**
 * scene.js — WebGL scroll stage.
 *
 *  Phase 1  HERO    the banner video (same <video> element as the DOM hero) is drawn
 *                   full-screen, then shrinks into a curved CRT screen while the
 *                   background turns white.
 *  Phase 2  WORKS   screens sit on a tilted cylinder; scrolling rotates the next one
 *                   up into the centre (with a short dwell on each).
 *  Phase 3  ABOUT   the last screen scales up to fill the viewport and the about
 *                   copy types in over it.
 *
 * Every screen is a single plane with a custom shader: rounded, outward-bowing
 * edges, fisheye, RGB split, scanlines, aperture mask, grain, glitch band, rim
 * light and drop shadow. A full-frame post pass adds global bulge/vignette/glitch.
 */
import * as THREE from "three";

/* ───────────────────────── content ───────────────────────── */
const ITEMS = [
  { video: ".hero__video", alignY: 0, title: "Alan Thomas", cat: "UI/UX & Graphic Designer" },
  { src: "assets/images/tri-town-roofing.jpg",   title: "Florida Roofing Website Redesign", cat: "Brand & Web Design" },
  { src: "assets/images/realtor-platform.jpg?v=2",   title: "Realtor Website Design", cat: "UI/UX Design" },
  { src: "assets/images/luxury-real-estate.jpg?v=2", title: "Luxury Real Estate Website Design", cat: "UI/UX Design" },
  { src: "assets/images/graphic-design.jpg",     title: "Graphic Design Projects", cat: "Visual Identity" },
  { src: "assets/images/brand-identity.jpg",     title: "Logo Design & Brand Identity", cat: "Branding" },
  { about: true, title: "About Me", cat: "Profile" },
];
const N = ITEMS.length;
const LAST = N - 1;

/* ───────────────────────── timeline (in viewport heights) ───────────────────────── */
const S_HERO = 1.1;   // hero → screen
let STEP = window.innerWidth <= 600 ? 0.62 : 0.95;    // scroll per carousel item (phones: shorter, so there is less empty scrolling between slides)
// Phone or not is re-checked on every resize (see resize()), so rotating or switching device view never keeps the wrong timings.
let PHONE = window.innerWidth <= 600;
let CMAX = PHONE ? LAST - 1 : LAST;   // phones: the carousel stops on the last project; About Me slides up over it
const S_ABOUT = 1.1;  // last screen → full viewport; the About section then scrolls over it
const HOLD = 0;
window.__swStart = S_HERO;
window.__swFirst = S_HERO + STEP;   // scroll (in viewport heights) where the first project (Florida Roofing) is in focus
// phones: About Me starts sliding in as soon as the last project has settled
const totalFor = () => PHONE ? S_HERO + CMAX * STEP + 0.9 : S_HERO + LAST * STEP + S_ABOUT + HOLD;
let TOTAL = totalFor();

/* ───────────────────────── look ───────────────────────── */
const BG_DARK = new THREE.Color("#0c0a08");
const BG_LIGHT = new THREE.Color("#ececea");
const PAD = 1.32;            // plane is bigger than the screen so the shadow fits
const CARD_ASPECT = 1.55;
const CARD_K = 0.0;          // edge bow (flat screens — no lens)
const CARD_RADIUS = 30;      // px
const CARD_FISH = 0.0;

/* ───────────────────────── helpers ───────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* 4 corner pairs → CSS perspective transform: maps (0,0),(w,0),(w,h),(0,h) onto dst */
function homography(dst, w, h) {
  const src = [[0, 0], [w, 0], [w, h], [0, h]];
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  }
  for (let c = 0; c < 8; c++) {                     // gaussian elimination, partial pivoting
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < 8; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = new Array(8).fill(0);
  for (let r = 7; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < 8; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return x;                                          // [a,b,c,d,e,f,g,h]
}

/* ───────────────────────── setup ───────────────────────── */
const canvas = document.getElementById("gl");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
} catch (e) {
  document.documentElement.classList.add("no-gl");
  throw e;
}

// Work entirely in display (sRGB) space: textures are not decoded and the output is
// not re-encoded, so the banner frame is byte-identical to the DOM <video>.
THREE.ColorManagement.enabled = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 10, 20000);
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });

let W = 1, H = 1, DPR = 1;

/* ───────────────────────── shaders ───────────────────────── */
const screenVert = /* glsl */ `
  uniform float uPad;
  uniform float uBulge;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    vec2 q = (uv * 2.0 - 1.0) * uPad;
    p.z += uBulge * (1.0 - 0.5 * clamp(dot(q, q), 0.0, 2.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const screenFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform vec2  uSize;
  uniform float uPad, uFx, uK, uRadius, uFish, uTime, uAlpha;
  uniform float uImgAspect, uAlignY, uGlitch, uGlitchY, uDpr, uShadow, uSeed, uZoom; uniform vec2 uPan;
  varying vec2 vUv;

  float sdRound(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  vec2 cover(vec2 b) {
    float sa = uSize.x / uSize.y;
    vec2 uv = b;
    if (sa > uImgAspect) { float f = uImgAspect / sa; uv.y = b.y * f + (1.0 - f) * (1.0 - uAlignY); }
    else                 { float f = sa / uImgAspect; uv.x = b.x * f + (1.0 - f) * 0.5; } uv = (uv - 0.5) / uZoom + 0.5 + uPan;
    return uv;
  }

  void main() {
    vec2 hs = uSize * 0.5;
    vec2 p  = (vUv * 2.0 - 1.0) * uPad;
    vec2 q  = p * (1.0 + uK * p.yx * p.yx);          // outward-bowing edges
    float sd = sdRound(q * hs, hs, uRadius);           // px distance to screen edge

    // drop shadow (offset down, soft)
    vec2 ps = p - vec2(0.0, -34.0 / hs.y);
    vec2 qs = ps * (1.0 + uK * ps.yx * ps.yx);
    float sds = sdRound(qs * hs, hs * 0.96, uRadius);
    float shadow = (1.0 - smoothstep(-40.0, 70.0, sds)) * 0.32 * uShadow;

    float aa = 1.2;
    float inside = 1.0 - smoothstep(-aa, aa, sd);
    if (inside <= 0.0 && shadow <= 0.002) discard;

    // glitch band: per-line horizontal tearing
    float vy = q.y * 0.5 + 0.5;
    float band = smoothstep(0.075, 0.0, abs(vy - uGlitchY)) * uGlitch;
    float line = hash(vec2(floor(vy * uSize.y / 3.0), floor(uTime * 24.0) + uSeed));
    vec2 tq = q;
    tq.x += band * (line - 0.5) * 0.22;

    // fisheye: magnify centre
    float r2 = dot(tq, tq);
    tq *= 1.0 - uFish * (1.0 - 0.5 * r2);

    vec2 b  = tq * 0.5 + 0.5;
    vec2 ca = vec2(band * 0.025, 0.0);
    vec3 col;
    col.r = texture2D(uTex, cover(b + ca)).r;
    col.g = texture2D(uTex, cover(b)).g;
    col.b = texture2D(uTex, cover(b - ca)).b;

    // scanlines + aperture grille
    float py = gl_FragCoord.y / uDpr;
    float sl = 0.5 + 0.5 * sin(py * 3.14159 / 1.5);


    // inner vignette, bezel shade, rim light, gloss
    // (edge vignette removed — flat screen)
    float shade = smoothstep(-5.0, -0.5, sd);
    col = mix(col, vec3(0.04), shade * 0.25 * uFx);
    float rim = smoothstep(-3.0, -1.2, sd) * (1.0 - smoothstep(-1.2, 0.6, sd));
    col = mix(col, vec3(0.9), rim * 0.85 * uFx);
    float gloss = smoothstep(0.55, -0.9, q.x * 0.6 + q.y * -1.0) * (1.0 - smoothstep(0.0, 1.0, r2));
    col += gloss * 0.045 * uFx;

    float alpha = inside + shadow * (1.0 - inside);
    vec3 rgb = col * (inside / max(alpha, 1e-4));
    gl_FragColor = vec4(rgb, alpha * uAlpha);
  }
`;

const postVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const postFrag = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uFx, uK, uTime, uGlitch, uGlitchY;
  uniform vec2 uRes;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r2 = dot(p, p);
    vec2 d = p * (1.0 - uK + uK * r2 * 0.5);          // whole-frame bulge
    vec2 uv = d * 0.5 + 0.5;

    float band = smoothstep(0.09, 0.0, abs(uv.y - uGlitchY)) * uGlitch;
    uv.x += band * (hash(vec2(floor(uv.y * uRes.y / 2.0), floor(uTime * 20.0))) - 0.5) * 0.035;

    vec2 ca = vec2(band * 0.006, 0.0);
    vec3 c;
    c.r = texture2D(tDiffuse, uv + ca).r;
    c.g = texture2D(tDiffuse, uv).g;
    c.b = texture2D(tDiffuse, uv - ca).b;

    // (frame vignette removed)

    gl_FragColor = vec4(c, 1.0);
  }
`;

/* ───────────────────────── background "terminal" text ───────────────────────── */
function makeTerminalTexture() {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 2048;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(0,0,0,0)";
  g.fillRect(0, 0, c.width, c.height);
  g.font = "500 22px 'Geist Mono', monospace";
  g.fillStyle = "rgba(20,20,20,0.16)";
  const words = [
    "alan.thomas", "portfolio_2026", "ui/ux", "graphic.design", "brand.identity", "render()",
    "scroll.progress", "tri-town.roofing", "luxury.real.estate", "realtor.platform", "status: online",
    "frame++", "crt.scanline", "uniform float uFx;", "mesh.update()", "designing...", "exploring.ai",
  ];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 40; y < c.height; y += 34) {
    let x = 40 + Math.floor(rnd() * 6) * 40;
    const count = 2 + Math.floor(rnd() * 6);
    for (let i = 0; i < count && x < c.width - 200; i++) {
      const w = words[Math.floor(rnd() * words.length)];
      g.fillText((rnd() > 0.7 ? "> " : "") + w, x, y);
      x += g.measureText(w).width + 40 + rnd() * 160;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const termTex = makeTerminalTexture();
const termMat = new THREE.MeshBasicMaterial({ map: termTex, transparent: true, depthWrite: false, opacity: 0 });
const term = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), termMat);
term.position.z = -900;
term.renderOrder = -1;
scene.add(term);

/* ───────────────────────── About screen: a live miniature of the About Me section ───────────────────────── */
const aboutCanvas = document.createElement("canvas");
aboutCanvas.width = 1600; aboutCanvas.height = 900;
const aboutTex = new THREE.CanvasTexture(aboutCanvas);
aboutTex.minFilter = THREE.LinearFilter;
aboutTex.anisotropy = 4;

function drawAbout(w, h) {
  // plain dark panel only: the real About section (with its live text) fades in on top of it
  aboutCanvas.width = w; aboutCanvas.height = h;
  const g = aboutCanvas.getContext("2d");
  g.fillStyle = "#0E0E0E"; g.fillRect(0, 0, w, h);
  aboutTex.needsUpdate = true;
}
drawAbout(1600, 900);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawAbout(aboutCanvas.width, aboutCanvas.height));

/* ───────────────────────── screens ───────────────────────── */
const geo = new THREE.PlaneGeometry(1, 1, 48, 48);
const loader = new THREE.TextureLoader();
const videoSyncs = [];
let thumbsLoaded = 0;
const screens = ITEMS.map((item, i) => {
  const uniforms = {
    uTex: { value: null },
    uSize: { value: new THREE.Vector2(1, 1) },
    uPad: { value: PAD },
    uFx: { value: 1 },
    uK: { value: CARD_K },
    uRadius: { value: CARD_RADIUS },
    uFish: { value: CARD_FISH },
    uBulge: { value: 0 },
    uTime: { value: 0 },
    uAlpha: { value: 0 },
    uImgAspect: { value: 16 / 9 },
    uAlignY: { value: item.alignY ?? 0.5 }, uZoom: { value: 1 }, uPan: { value: new THREE.Vector2(0, 0) },
    uGlitch: { value: 0 },
    uGlitchY: { value: 0.5 },
    uDpr: { value: 1 },
    uShadow: { value: 1 },
    uSeed: { value: i * 17.0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: screenVert, fragmentShader: screenFrag,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.order = "YXZ";
  scene.add(mesh);

  if (item.about) {
    uniforms.uTex.value = aboutTex;
    uniforms.uImgAspect.value = aboutCanvas.width / aboutCanvas.height;
  } else if (item.video) {
    const video = document.querySelector(item.video);
    // Copy video frames into a canvas and texture that, instead of sampling the <video>
    // directly: browsers (Safari especially) can hand WebGL a black frame once the
    // video element is hidden (opacity 0 at hand-off) or paused on its last frame.
    // The texture is created only once the first frame is decodable, at the video's real size:
    // WebGL fixes a texture's storage size at first upload, so creating it tiny and growing it
    // later leaves the card black on some GPUs.
    let vc = null, vg = null, tex = null, lastT = -1;
    const setAspect = () => { if (video.videoWidth) uniforms.uImgAspect.value = video.videoWidth / video.videoHeight; };
    video.addEventListener("loadedmetadata", setAspect);
    setAspect();
    videoSyncs.push(() => {
      if (video.readyState < 2 || !video.videoWidth) return;
      if (!tex) {
        vc = document.createElement("canvas");
        vc.width = video.videoWidth; vc.height = video.videoHeight;
        vg = vc.getContext("2d");
        tex = new THREE.CanvasTexture(vc);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        uniforms.uTex.value = tex;
        setAspect();
      } else if (video.currentTime === lastT && video.paused) {
        return;                                                    // nothing new to upload
      }
      vg.drawImage(video, 0, 0, vc.width, vc.height);
      lastT = video.currentTime;
      tex.needsUpdate = true;
    });
  } else {
    loader.load(item.src, (tex) => {
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      uniforms.uImgAspect.value = tex.image.width / tex.image.height;
      uniforms.uTex.value = tex;
      if (++thumbsLoaded === ITEMS.filter((it) => it.src && !it.video && !it.about).length) window.__thumbsReady = true, window.dispatchEvent(new Event("thumbs-ready"));
    });
  }
  return { mesh, uniforms };
});

/* ───────────────────────── post pass ───────────────────────── */
const postUniforms = {
  tDiffuse: { value: rt.texture },
  uFx: { value: 0 }, uK: { value: 0 }, uTime: { value: 0 },
  uGlitch: { value: 0 }, uGlitchY: { value: 0.5 },
  uRes: { value: new THREE.Vector2(1, 1) },
};
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({ uniforms: postUniforms, vertexShader: postVert, fragmentShader: postFrag, depthTest: false, depthWrite: false })
));

/* ───────────────────────── DOM hooks ───────────────────────── */
const track = document.querySelector(".scroll-track");
const heroMedia = document.querySelector(".hero__media");
const heroContent = document.querySelector(".hero__bottom");
const hudWorks = document.querySelector(".hud--works");
const listItems = [...document.querySelectorAll(".hud-works__items li")];
const detailTitle = document.querySelector(".hud-works__title");
const detailCat = document.querySelector(".hud-works__cat");
const aboutEl = document.getElementById("about-section");
const aboutWrapper = document.getElementById("about-scroll-wrapper");
const worksHeading =document.querySelector(".hud-works__heading");

/* case-study pages: click the focused card to open it */
const CASE_PAGES = { 1: "work/florida-roofing.html", 2: "work/realtor-website.html", 3: "work/luxury-realestate.html", 4: "work/graphic-design.html", 5: "work/logo-design.html" };   // item index → page
let hoverOK = false;   // true only while a work card sits settled in the centre of Selected Works
let _cardRect = { x0: 0, x1: 0, y0: 0, y1: 0 };
function overCard(e) {
  const i = activeIdx;
  return hoverOK && worksShown && !document.body.classList.contains("about-live") &&
    e.clientX > _cardRect.x0 && e.clientX < _cardRect.x1 && e.clientY > _cardRect.y0 && e.clientY < _cardRect.y1;
}
/* Hover treatment for a clickable work (after portbase.framer.website):
   white "See the work" pill that trails the pointer, an arrow chip on the card corner,
   and the artwork zooms in and drifts slightly with the pointer. */
const badge = document.createElement("div");
badge.className = "cursor-badge";
badge.textContent = "See the work";
document.body.append(badge);
const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
let mx = -1, my = -1, bx = 0, by = 0, hov = 0, panX = 0, panY = 0, badgeWas = false;
window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
document.addEventListener("mouseleave", () => { mx = my = -1; });
function hoverTick() {
  const on = fine && mx >= 0 && overCard({ clientX: mx, clientY: my });
  document.body.style.cursor = on && CASE_PAGES[activeIdx] ? "pointer" : "";
  if (on && !badgeWas) { bx = mx; by = my; }
  badgeWas = on;
  bx += (mx - bx) * 0.16; by += (my - by) * 0.16;
  badge.style.transform = `translate(${bx + 16}px, ${by + 16}px)`;
  badge.classList.toggle("is-on", on);
  hov += ((on ? 1 : 0) - hov) * 0.1;
  const nx = on ? (mx - W / 2) / (_cardRect.x1 - _cardRect.x0) : 0;
  const ny = on ? (my - H / 2) / (_cardRect.y1 - _cardRect.y0) : 0;
  panX += (nx * 0.03 - panX) * 0.08; panY += (-ny * 0.03 - panY) * 0.08;
  screens.forEach((sc, i) => {
    const u = sc.uniforms, cur = i === activeIdx;
    u.uZoom.value = 1 + 0.1 * (cur ? hov : 0);
    u.uPan.value.set(cur ? panX * hov : 0, cur ? panY * hov : 0);
  });
  requestAnimationFrame(hoverTick);
}
requestAnimationFrame(hoverTick);window.addEventListener("click", (e) => {
  if (e.target.closest && e.target.closest("a, button, .nav, .after, #mw-viewer")) return;   // not for taps on About / More Works / the viewer
  if (overCard(e) && CASE_PAGES[activeIdx]) { const to = CASE_PAGES[activeIdx]; window.sfxClick && window.sfxClick(); sessionStorage.setItem("swReturn", String(window.scrollY)); setTimeout(() => { window.location.href = to; }, 170); }
});
/* text scramble, used for the HUD */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/_<>*+";
const scrambles = new WeakMap();
function scramble(el, text, duration = 650) {
  const prev = scrambles.get(el);
  if (prev) cancelAnimationFrame(prev);
  const start = performance.now();
  const step = (now) => {
    const t = clamp((now - start) / duration);
    const reveal = Math.floor(t * text.length);
    let out = "";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (i < reveal || ch === " ") out += ch;
      else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (t < 1) scrambles.set(el, requestAnimationFrame(step));
    else { el.textContent = text; scrambles.delete(el); }
  };
  scrambles.set(el, requestAnimationFrame(step));
}

function setHudVisible(el, o) {
  el.style.opacity = o.toFixed(3);
  el.classList.toggle("is-visible", o > 0.001);
}

/* ───────────────────────── resize ───────────────────────── */
function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  PHONE = W <= 600;
  STEP = PHONE ? 0.62 : 0.95;
  window.__swFirst = S_HERO + STEP;
  CMAX = PHONE ? LAST - 1 : LAST;
  TOTAL = totalFor();
  if (PHONE && aboutEl) {   // drop anything the desktop hand-off left on the section
    aboutEl.classList.remove("is-scaling");
    aboutEl.style.transform = aboutEl.style.borderRadius = aboutEl.style.opacity = aboutEl.style.width = aboutEl.style.height = "";
  }
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(W, H, false);
  rt.setSize(Math.floor(W * DPR), Math.floor(H * DPR));
  camera.aspect = W / H;
  camera.position.set(0, 0, (H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.updateProjectionMatrix();
  postUniforms.uRes.value.set(W * DPR, H * DPR);
  screens.forEach((s) => (s.uniforms.uDpr.value = DPR));
  // About screen = the real viewport at full size, so the hand-off to the DOM section is seamless
  const aw = Math.min(Math.round(W * DPR), 2400), ah = Math.round(aw * H / W);
  drawAbout(aw, ah);
  screens[LAST].uniforms.uImgAspect.value = W / H;
  track.style.height = `${(TOTAL + 1) * H}px`;

  // terminal plane: fill the view at its depth
  const dist = camera.position.z - term.position.z;
  const vh = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  term.scale.set(vh * (W / H) * 1.2, vh * 1.2, 1);
  termTex.repeat.set((W / H) * 1.2 * (vh / 2048) * 0.9, 1.2 * (vh / 2048) * 0.9);
}
window.addEventListener("resize", resize);
resize();

/* ───────────────────────── input ───────────────────────── */
let smoothY = window.scrollY;
window.addEventListener("nav-jump", () => { smoothY = window.scrollY; });   // menu jump: land on the section, do not sweep through the others
let pointerX = 0, pointerY = 0, px = 0, py = 0;
window.addEventListener("pointermove", (e) => {
  pointerX = (e.clientX / W) * 2 - 1;
  pointerY = (e.clientY / H) * 2 - 1;
});

/* glitch bursts */
let burst = 0, burstY = 0.5, nextBurst = 1.5;

/* HUD state */
let activeIdx = -1;
const headingFor = (i) => (i > 0 && i < LAST ? ITEMS[i].title : "");   // the top "Selected Work" title covers the intro, so no bottom-left duplicate
let worksShown = false;

/* ───────────────────────── frame ───────────────────────── */
const clock = new THREE.Clock();
const _bg = new THREE.Color();

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  for (const sync of videoSyncs) sync();

  // smoothed scroll (Lenis-like inertia on top of native scroll)
  const prevY = smoothY;
  smoothY += (window.scrollY - smoothY) * (1 - Math.exp(-dt * (window.__lenis ? 16 : 7.5)));
  if (Math.abs(window.scrollY - smoothY) < 0.05) smoothY = window.scrollY;
  const vel = (smoothY - prevY) / H / Math.max(dt, 1e-3); // viewports per second

  const y = smoothY / H;
  const eh = easeInOut(clamp(y / S_HERO));                          // hero → card
  const cRaw = clamp((y - S_HERO) / STEP, 0, CMAX);                  // carousel
  const ci = Math.floor(cRaw);
  const c = Math.min(CMAX, ci + smooth(0.18, 0.82, cRaw - ci));      // dwell on each item
  const ta = PHONE ? 0 : easeInOut(clamp((y - S_HERO - LAST * STEP) / S_ABOUT)); // about → full

  // The real About section is the carousel card (desktop/tablet). It is "live" (sticky, normal
  // flow) only once the stage has finished AND the page has actually reached it, so the hand-off
  // is geometric: fixed full-viewport frame == pinned sticky frame, no jump.
  const domAbout = W > 600;
  const wTop = aboutWrapper ? aboutWrapper.getBoundingClientRect().top : 1e9;
  const aboutLive = domAbout ? (ta >= 0.999 && wTop <= 0.5) : ta >= 0.999;
  document.body.classList.toggle("about-live", aboutLive);

  // glitch: scroll velocity + random bursts
  nextBurst -= dt;
  if (nextBurst <= 0) { burst = 1; burstY = Math.random(); nextBurst = 2 + Math.random() * 4; }
  burst = Math.max(0, burst - dt * 6);
  const glitch = 0; // grain-free: no scroll/burst tearing
  const glitchY = burst > 0 ? burstY : 0.5 + 0.35 * Math.sin(time * 1.7);

  // pointer parallax
  px += (pointerX - px) * (1 - Math.exp(-dt * 4));
  py += (pointerY - py) * (1 - Math.exp(-dt * 4));

  hoverOK = eh > 0.98 && ta < 0.01 && Math.abs(c - Math.round(c)) < 0.1 && Math.round(c) > 0 && Math.round(c) < LAST;
  const fx = eh;
  const mobile = W < 768;
  const tablet = !mobile && W <= 1024 && H > 500;   // tablets: bigger cards, still clear of the nav and the caption
  const phone = W <= 600;   /* phones: a wider, taller card (the artwork is cropped a little at the sides) */
  const cardW = mobile ? W * (phone ? 0.92 : 0.86) : tablet ? Math.min(W * 0.78, H * 0.56 * CARD_ASPECT) : Math.min(W * 0.57, H * 0.64 * CARD_ASPECT);
  const cardH = cardW / (phone ? 1.3 : CARD_ASPECT);
  _cardRect = { x0: W / 2 - cardW / 2, x1: W / 2 + cardW / 2, y0: H / 2 - cardH / 2, y1: H / 2 + cardH / 2 };
  const R = H * (tablet ? 1.16 : 1.0);   // tablets: more space between cards so the next one stays off the caption
  const A = 0.66;                      // radians between screens on the cylinder
  const TILT = -0.32;                  // cylinder roll → diagonal flow
  const spreadX = W * (mobile ? 0.08 : 0.2);

  screens.forEach(({ mesh, uniforms: u }, i) => {
    const d = i - c;
    // others fly in from further out during the hero phase, and out during about
    const Reff = R * (1 + (1 - eh) * 1.4 + ta * 1.2);
    const theta = d * A * (1 + ta * 0.6);
    let x = d * spreadX;
    let yy = -Math.sin(theta) * Reff;
    let z = (Math.cos(theta) - 1) * Reff;
    // roll the cylinder (positions only; centre screen stays level)
    const cr = Math.cos(TILT * eh), sr = Math.sin(TILT * eh);
    [x, yy] = [x * cr - yy * sr, x * sr + yy * cr];

    // the About screen has the viewport's aspect so it can scale 1:1 into the real section
    const hCard = (i === LAST && domAbout) ? cardW * H / W : cardH;
    let w = cardW, h = hCard;
    let rx = theta, ry = -d * 0.18, rz = TILT * eh * clamp(Math.abs(d)) * Math.sign(d || 1) * 0.6;
    let fxi = 1, k = CARD_K, rad = CARD_RADIUS, fish = CARD_FISH, shadow = 1;
    let alpha = 1 - smooth(1.35, 1.9, Math.abs(theta));

    if (i === 0) {                     // the banner
      w = lerp(W + 4, cardW, eh); h = lerp(H + 4, cardH, eh);   /* +4: keeps the soft card edge off screen at rest */
      fxi = eh; k = CARD_K * eh; rad = CARD_RADIUS * eh; fish = CARD_FISH * eh; shadow = eh;
    } else {
      alpha *= smooth(0.05, 0.45, eh);
    }
    if (i === LAST && !domAbout) alpha = 0;   // phones: no black About card, the static section just slides up over the last project
    else if (i === LAST && ta > 0) {        // about: scale to full viewport
      x = lerp(x, 0, ta); yy = lerp(yy, 0, ta); z = lerp(z, 0, ta);
      rx = lerp(rx, 0, ta); ry = lerp(ry, 0, ta); rz = lerp(rz, 0, ta);
      // flattens quickly: from here the live DOM About section (same aspect) scales on top of it
      const flat = smooth(0, 0.3, ta);
      k = lerp(CARD_K, 0, flat); rad = lerp(CARD_RADIUS, 0, ta); fish = lerp(CARD_FISH, 0, flat);
      fxi = 1 - flat; shadow = 1 - ta; alpha = 1;
      w = lerp(cardW, W, ta); h = lerp(hCard, H, ta);
    } else if (i !== LAST) {
      alpha *= 1 - smooth(0.0, 0.6, ta);
    }

    mesh.visible = alpha > 0.002;
    mesh.position.set(x, yy, z);
    mesh.rotation.set(rx, ry, rz);
    const pad = W <= 1024 ? Math.max(PAD, 1 + 230 / Math.min(w, h)) : PAD;   /* small cards need a roomier plane or the soft shadow is cut off in a hard edge */ mesh.scale.set(w * pad, h * pad, 1); u.uPad.value = pad;
    mesh.renderOrder = Math.round(z);

    u.uSize.value.set(w, h);
    u.uFx.value = fxi;
    u.uK.value = k;
    u.uRadius.value = rad;
    u.uFish.value = fish;
    u.uBulge.value = 40 * fxi;
    u.uShadow.value = shadow;
    u.uAlpha.value = alpha;
    u.uTime.value = time;
    u.uGlitch.value = glitch * fxi * (Math.abs(d) < 0.6 ? 1 : 0.4);
    u.uGlitchY.value = glitchY;
  });

  // background
  _bg.copy(BG_DARK).lerp(BG_LIGHT, smooth(0.05, 0.6, eh) * (1 - smooth(0.85, 1, ta)));
  if (aboutLive) screens[LAST].mesh.visible = false; // the live DOM section is showing now
  renderer.setClearColor(_bg, 1);
  termMat.opacity = 0; // background code-text removed (read as noise)
  termTex.offset.y = -y * 0.12;

  // camera parallax (off while the untouched banner is showing)
  camera.position.x = px * 18 * fx;
  camera.position.y = -py * 12 * fx;
  camera.lookAt(0, 0, 0);

  // Pin the real About section onto its WebGL card: project the card's corners with the same
  // camera and apply the matching perspective transform to the DOM section.
  if (aboutEl && domAbout) {
    const s = screens[LAST], su = s.uniforms;
    const staged = !aboutLive && su.uAlpha.value > 0.002;
    aboutEl.classList.toggle("is-scaling", staged);
    if (staged) {
      camera.updateMatrixWorld();
      s.mesh.updateMatrixWorld(true);
      const half = 0.5 / su.uPad.value / (1 + su.uK.value);       // sit just inside the bowed screen outline
      const pts = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([cx, cy]) => {
        const v = s.mesh.localToWorld(new THREE.Vector3(cx * half, cy * half, 0)).project(camera);
        return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
      });
      const m = homography(pts, W, H);
      const scl = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) / W;
      aboutEl.style.width = W + "px"; aboutEl.style.height = H + "px";
      aboutEl.style.transform = `matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,1)`;
      aboutEl.style.borderRadius = `${su.uRadius.value / Math.max(scl, 0.05)}px`;
      aboutEl.style.opacity = su.uAlpha.value.toFixed(3);
    } else {
      aboutEl.style.transform = ""; aboutEl.style.borderRadius = "";
      aboutEl.style.opacity = ""; aboutEl.style.width = ""; aboutEl.style.height = "";
    }
  }

  // post
  postUniforms.uFx.value = fx;
  postUniforms.uK.value = 0.0;
  postUniforms.uTime.value = time;
  postUniforms.uGlitch.value = glitch * 0.35 * fx;
  postUniforms.uGlitchY.value = 1 - glitchY;

  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);

  updateDom(eh, c, ta);
  requestAnimationFrame(frame);
}

function updateDom(eh, c, ta) {
  // hand the banner over to WebGL as soon as the transition starts
  // One renderer for the banner: once the WebGL copy of the video exists, show that from the very top,
  // so nothing swaps (and no colour shifts) when scrolling starts. Only the cursor light stays in the DOM and fades out.
  const oneCopy = !!screens[0].uniforms.uTex.value && Math.abs(renderer.domElement.clientHeight - H) < 2;
  heroMedia.classList.toggle("gl-banner", oneCopy);
  heroMedia.classList.toggle("is-handed-off", !oneCopy && eh > 0.0005);
  heroMedia.style.opacity = oneCopy ? (1 - smooth(0, 0.08, eh)).toFixed(3) : "";
  heroContent.style.opacity = (1 - clamp(eh * 3.2)).toFixed(3);
  document.body.classList.toggle("is-light", eh > 0.45);


  // works HUD
  const wo = smooth(0.55, 0.9, eh) * (1 - smooth(0.0, 0.04, ta)) * (1 - smooth(LAST - 0.85, LAST - 0.55, c));
  setHudVisible(hudWorks, wo);
  if (wo > 0.5 && !worksShown) { worksShown = true; scramble(worksHeading, headingFor(activeIdx), 500); }
  if (wo < 0.05) worksShown = false;

  const idx = Math.round(c);
  if (idx !== activeIdx) {
    activeIdx = idx;
    listItems.forEach((li) => li.classList.toggle("is-active", +li.dataset.i === idx));
    const it = ITEMS[idx];
    if (idx > 0 && idx < LAST) {
      scramble(worksHeading, it.title, 450);
      scramble(detailTitle, `0${idx} / 0${LAST - 1}`);
      scramble(detailCat, CASE_PAGES[idx] ? `${it.cat} · View case study ↗` : it.cat, 500);
    } else {
      if (idx === 0) worksHeading.textContent = "";
      detailTitle.textContent = "";
      detailCat.textContent = "";
    }
  }

}

requestAnimationFrame(frame);
