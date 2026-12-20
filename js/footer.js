// ─── ICON ASSETS ─────────────────────────────────────────────────────────────
// Each icon is listed twice → 14 independent physics badges (7 pairs)
const ICONS = [
  // Row 0 (cols 0-6): PS · FG · GP · AT · IL · FR · CL
  { name: 'Photoshop',   src: 'assets/footer-icon/Photoshop.png'    },
  { name: 'Figma',       src: 'assets/footer-icon/Figma.png'        },
  { name: 'ChatGPT',     src: 'assets/footer-icon/ChatGPT-Logo.png' },
  { name: 'At',          src: 'assets/footer-icon/at_.png'          },
  { name: 'Illustrator', src: 'assets/footer-icon/Illustrator.png'  },
  { name: 'Framer',      src: 'assets/footer-icon/Framer.png'       },
  { name: 'Claude',      src: 'assets/footer-icon/claude-logo.png'  },
  // Row 1 (cols 0-6): IL · FR · CL · PS · FG · GP · AT
  // — every column now has two DIFFERENT icons
  { name: 'Illustrator', src: 'assets/footer-icon/Illustrator.png'  },
  { name: 'Framer',      src: 'assets/footer-icon/Framer.png'       },
  { name: 'Claude',      src: 'assets/footer-icon/claude-logo.png'  },
  { name: 'Photoshop',   src: 'assets/footer-icon/Photoshop.png'    },
  { name: 'Figma',       src: 'assets/footer-icon/Figma.png'        },
  { name: 'ChatGPT',     src: 'assets/footer-icon/ChatGPT-Logo.png' },
  { name: 'At',          src: 'assets/footer-icon/at_.png'          }
];

// ─── PHYSICS ─────────────────────────────────────────────────────────────────
(function () {
  'use strict';

  const { Engine, Bodies, Body, Composite, Events } = Matter;

  // Badge size (slightly smaller so they fit better in full-footer space)
  const BADGE_D      = 88;
  const BADGE_R      = BADGE_D / 2;
  const DAMPING      = 0.008;   // very light air drag → badges glide freely
  const RESTITUTION  = 0.65;    // bouncy
  const FRICTION     = 0.03;
  const MOUSE_FORCE  = 0.055;
  const MOUSE_RADIUS = 180;

  let engine, bodies = [], badges = [], layer, containerEl;
  let mouseX = -1e9, mouseY = -1e9;
  let gen = 0;

  // ── Rasterise the heading text into letter-shape collision bodies ──────────
  // We draw the text onto a hidden canvas at a coarse resolution,
  // then sample the filled pixels to build a grid of tiny static circles.
  // This gives accurate per-letter collision without any invisible boxes.
  function buildTextBodies(container, textEl, engine, GRID) {
    // GRID = pixel sampling step (smaller = more accurate but heavier)
    const cRect  = container.getBoundingClientRect();
    const tRect  = textEl.getBoundingClientRect();

    // Position of text relative to container
    const tLeft  = tRect.left  - cRect.left;
    const tTop   = tRect.top   - cRect.top;
    const tW     = tRect.width;
    const tH     = tRect.height;

    // Build canvas same size as text block
    const canvas = document.createElement('canvas');
    const scale  = 1; // 1:1 — we just need filled vs empty
    canvas.width  = Math.ceil(tW  * scale);
    canvas.height = Math.ceil(tH  * scale);
    const ctx = canvas.getContext('2d');

    // Fill canvas with font geometry matching the DOM text
    // Read computed font properties from an actual span
    const spans = textEl.querySelectorAll('span');
    if (!spans.length) return;

    const sStyle    = window.getComputedStyle(spans[0]);
    const fontSize  = parseFloat(sStyle.fontSize);
    const fontWeight = sStyle.fontWeight;
    const fontFamily = sStyle.fontFamily;
    const lineHeight = fontSize * 1.1; // matches CSS line-height: 1.1

    ctx.fillStyle = '#000';
    ctx.font = `${fontWeight} ${fontSize * scale}px ${fontFamily}`;
    ctx.textBaseline = 'top';

    const lines = Array.from(spans).map(s => s.textContent);
    lines.forEach(function (line, i) {
      ctx.fillText(line, 0, i * lineHeight * scale);
    });

    // Sample pixels in a grid
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const wallOpts = {
      isStatic: true, isSensor: false,
      friction: FRICTION, restitution: RESTITUTION * 0.4,
      collisionFilter: { category: 0x0002, mask: 0x0001 }
    };

    const step  = GRID;
    const bodyR = step * 0.75; // slightly overlapping circles for smooth surface

    for (let py = 0; py < canvas.height; py += step) {
      for (let px = 0; px < canvas.width; px += step) {
        const idx = (py * canvas.width + px) * 4;
        const alpha = imgData[idx + 3]; // alpha channel
        if (alpha > 60) {
          // This pixel is inside a letter — place a static collision circle here
          const worldX = tLeft + (px / scale) + bodyR;
          const worldY = tTop  + (py / scale) + bodyR;
          Composite.add(engine.world,
            Bodies.circle(worldX, worldY, bodyR, wallOpts)
          );
        }
      }
    }
  }

  function init() {
    gen++;
    const myGen = gen;

    containerEl = document.getElementById('footerBody');
    const textEl = document.getElementById('footerMessage');
    if (!containerEl || !textEl) return;

    const W = containerEl.offsetWidth;
    const H = containerEl.offsetHeight;

    // ── DOM layer ──
    layer = document.getElementById('physics-layer');
    layer.innerHTML = '';
    bodies = [];
    badges = [];

    // ── Engine ──
    engine = Engine.create({ enableSleeping: false });
    engine.gravity.y = 0.6;  // lighter gravity — badges float more gently
    engine.gravity.x = 0;

    // Badge collision category
    const BADGE_CAT = 0x0001;
    const TEXT_CAT  = 0x0002;

    // ── Boundary walls (full footer) ──
    const wallOpts = { isStatic: true, friction: FRICTION, restitution: RESTITUTION * 0.5,
      collisionFilter: { category: TEXT_CAT, mask: BADGE_CAT } };
    Composite.add(engine.world, Bodies.rectangle(W/2,    H + 25,  W * 2, 50,    wallOpts)); // floor
    Composite.add(engine.world, Bodies.rectangle(W + 25, H/2,     50,    H * 2, wallOpts)); // right
    Composite.add(engine.world, Bodies.rectangle(-25,    H/2,     50,    H * 2, wallOpts)); // left
    Composite.add(engine.world, Bodies.rectangle(W/2,   -25,      W * 2, 50,    wallOpts)); // ceiling

    // ── Text collision bodies — letter shapes from canvas rasterisation ──
    // Grid of 10px: coarse enough to be fast, fine enough to follow letter outlines
    buildTextBodies(containerEl, textEl, engine, 10);

    // ── Create 14 badges (7 pairs) — 2 rows of 7, fully inside footer ──
    const count  = ICONS.length;      // 14
    const cols   = 7;                 // 7 per row → 2 rows of 7
    const rows   = Math.ceil(count / cols);  // 2
    const padX   = BADGE_R + 14;      // keep badges clear of left/right walls
    const padY   = BADGE_R + 10;
    const usableW  = W - padX * 2;
    const spacingX = usableW / (cols - 1);   // even spread, no clipping
    const spacingY = Math.min(BADGE_D + 18, (H * 0.52) / rows);

    for (let i = 0; i < count; i++) {
      const col    = i % cols;
      const row    = Math.floor(i / cols);
      // Row 2 offset by half a column so the two rows interleave horizontally
      const rowOffX = row === 1 ? spacingX * 0.5 : 0;
      const startX  = Math.min(padX + col * spacingX + rowOffX, W - padX);
      const startY  = padY + row * spacingY;

      const body = Bodies.circle(startX, startY, BADGE_R, {
        restitution: RESTITUTION,
        friction:    FRICTION,
        frictionAir: DAMPING,
        density:     0.001,
        label:       'badge',
        isStatic:    true,
        collisionFilter: { category: BADGE_CAT, mask: BADGE_CAT | TEXT_CAT }
      });
      Composite.add(engine.world, body);
      bodies.push(body);

      // DOM badge
      const el  = document.createElement('div');
      el.className = 'icon-badge';

      // Soft contrast backing — lifts warm/orange logos off the orange footer
      const bg = document.createElement('div');
      bg.className = 'logo-bg';
      el.appendChild(bg);

      // Single logo per badge
      const img = document.createElement('img');
      img.loading  = 'lazy';                   // footer is far down: don't compete with the top of the page
      img.src      = ICONS[i].src;
      img.alt      = ICONS[i].name;
      img.draggable = false;
      img.onerror  = function () {
        this.style.display = 'none';
        const fb = document.createElement('span');
        fb.textContent = ICONS[i].name[0];
        fb.style.cssText = 'color:#333;font-weight:800;font-size:1.6rem;position:relative;z-index:2;';
        el.appendChild(fb);
      };
      el.appendChild(img);
      el.style.left = (startX - BADGE_R) + 'px';
      el.style.top  = (startY - BADGE_R) + 'px';
      layer.appendChild(el);
      badges.push(el);

      // Staggered unfreeze with gentle initial velocity
      (function (b, delay) {
        setTimeout(function () {
          if (gen !== myGen) return;
          Body.setStatic(b, false);
          Body.setVelocity(b, {
            x: (Math.random() - 0.5) * 4,
            y: 0.5 + Math.random() * 1.5
          });
          Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.1);
        }, delay);
      })(body, 200 + i * 100);

      // Drag
      let dragging = false, dragOffX = 0, dragOffY = 0;
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        dragging = true;
        el.setPointerCapture(e.pointerId);
        const rect = layer.getBoundingClientRect();
        dragOffX = e.clientX - rect.left - body.position.x;
        dragOffY = e.clientY - rect.top  - body.position.y;
        Body.setStatic(body, true);
        el.style.cursor = 'grabbing';
      });
      el.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const rect = layer.getBoundingClientRect();
        Body.setPosition(body, {
          x: e.clientX - rect.left - dragOffX,
          y: e.clientY - rect.top  - dragOffY
        });
      });
      el.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        Body.setStatic(body, false);
        Body.setVelocity(body, { x: 0, y: 0 });
        el.style.cursor = 'grab';
      });
    }

    // ── Mouse repulsion — entire footer ──
    containerEl.addEventListener('mousemove', function (e) {
      const rect = containerEl.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    });
    containerEl.addEventListener('mouseleave', function () {
      mouseX = -1e9; mouseY = -1e9;
    });

    Events.on(engine, 'beforeUpdate', function () {
      if (gen !== myGen) return;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.isStatic) continue;
        const dx   = b.position.x - mouseX;
        const dy   = b.position.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < MOUSE_RADIUS && dist > 1) {
          const strength = (1 - dist / MOUSE_RADIUS) * MOUSE_FORCE;
          Body.applyForce(b, b.position, {
            x: (dx / dist) * strength,
            y: (dy / dist) * strength
          });
        }
      }
    });

    // ── Render loop ──
    let lastTime = performance.now();
    function loop(now) {
      if (gen !== myGen) return;
      const delta = Math.min(now - lastTime, 50);
      lastTime = now;
      Engine.update(engine, delta);

      const W2 = containerEl.offsetWidth;
      const H2 = containerEl.offsetHeight;

      for (let i = 0; i < bodies.length; i++) {
        const b  = bodies[i];
        const el = badges[i];
        const x  = b.position.x;
        const y  = b.position.y;

        // Recycle if escaped
        if (x < -BADGE_D || x > W2 + BADGE_D || y > H2 + BADGE_D) {
          Body.setPosition(b, {
            x: BADGE_R + Math.random() * (W2 - BADGE_D),
            y: -BADGE_R - Math.random() * 60
          });
          Body.setVelocity(b, { x: (Math.random() - 0.5) * 3, y: 1.5 });
          Body.setAngle(b, 0);
        }

        el.style.left      = (x - BADGE_R) + 'px';
        el.style.top       = (y - BADGE_R) + 'px';
        el.style.transform = 'rotate(' + b.angle + 'rad)';
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(function (now) { lastTime = now; loop(now); });
  }

  // Wait for fonts to load so canvas text measurement is accurate
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      setTimeout(init, 150);
    });
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 300); });
  } else {
    setTimeout(init, 300);
  }
})();