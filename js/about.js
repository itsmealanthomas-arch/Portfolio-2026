(function(){
(function () {
  /* Always built: CSS shows the static list at 600px and under, the rotating lines above that.
     So rotating a phone or switching device view needs no reload. */

  /* ── Content: each line is its own face ── */
  const FACES = [
    { type: 'text',   text: 'LEARN' },
    { type: 'text',   text: 'SOMETHING' },
    { type: 'text',   text: 'NEW,' },
    { type: 'text',   text: 'DESIGN' },
    { type: 'text',   text: 'SOMETHING' },
    { type: 'text',   text: 'NEW,' },
    { type: 'text',   text: 'EVERY' },
    { type: 'text',   text: 'SINGLE DAY.' },
    { type: 'button', text: 'KNOW MORE', href: '#about' },
  ];

  const N = FACES.length;   // 9 faces

  /* ── Geometry ──
     Each face height ≈ 56px (font-size × line-height 1).
     To avoid overlap: adjacent arc separation must exceed face height.
     Arc separation = 2 × R × sin(STEP/2).
     With R = 200, STEP = 20°: sep = 2×200×sin(10°) = 400×0.1736 ≈ 69px > 56px ✓
     Camera: PERSP = R × (500/150) ≈ 667px  (same ratio as reference)
  ── */
  // Use matchMedia so JS breakpoint matches CSS exactly (innerWidth can mismatch on some devices)
  const isMobile   = false;
  console.log('[about-me] isMobile=' + isMobile + ' innerWidth=' + window.innerWidth + ' matchMedia=' + window.matchMedia('(max-width: 600px)').matches);
  // Mobile geometry — tight drum so faces appear close together on a small screen.
  // Desktop face height ≈ 56px → STEP=20°, R=200 → arc sep≈69px ✓
  // Mobile face height ≈ 17px → STEP=10°, R=60 → arc sep=2×60×sin(5°)≈10px ✓
  // Large PERSP (600px) minimises perspective distortion on the small screen.
  const STEP_DEG   = isMobile ? 5 : 20;
  const RADIUS     = isMobile ? 40 : 200;
  // Fixed large perspective on mobile → minimal distortion between faces
  const PERSP      = isMobile ? 600 : Math.round(RADIUS * (500 / 150));
  // SCROLL_PX per face. Desktop: 200px. Mobile: 80px.
  // Active travel = (N-1)×80 = 640px. Dwell = 300px.
  // Wrapper on mobile: calc(100vh + 940px).
  const SCROLL_PX  = isMobile ? 60 : 200;
  // Sync wrapper height with JS scroll travel (overrides CSS media query as source of truth)
  const setWrapperHeight = () => {   // every line, then a short rest on Know More (CSS overrides this with auto on phones)
    document.getElementById('about-scroll-wrapper').style.height =
      Math.round(window.innerHeight + (FACES.length - 1) * SCROLL_PX + 200) + 'px';
  };
  setWrapperHeight();
  window.addEventListener('resize', setWrapperHeight);

  const wrapperEl = document.getElementById('about-scroll-wrapper');
  const driverEl = document.getElementById('scrollDriver');
  const anchorEl = document.getElementById('cylinderAnchor');
  const cylEl    = document.getElementById('cylinder');
  const dotsEl   = document.getElementById('progressDots');

  /* ── Build faces ── */
  FACES.forEach((face, i) => {
    const li = document.createElement('li');
    li.className = 'cylinder-face';
    li.id = 'face' + i;

    if (face.type === 'button') {
      const a = document.createElement('a');
      a.className = 'know-more-btn';
      a.href = face.href;
      a.innerHTML = '<svg class="km-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4M6 4h14v14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="butt" stroke-linejoin="miter"/></svg><span class="km-text"></span>';
      a.querySelector('.km-text').textContent = face.text;
      li.appendChild(a);
    } else {
      const span = document.createElement('span');
      span.className = 'face-text';
      span.textContent = face.text;
      li.appendChild(span);
    }

    cylEl.appendChild(li);
  });

  /* ── Driver height: fills the sticky section (scroll travel is in the wrapper) ── */
  driverEl.style.height = '100%';

  /* ── Progress dots ── */
  FACES.forEach((_, i) => {
    const btn = document.createElement('button');
    btn.className = 'dot' + (i === 0 ? ' active' : '');
    btn.setAttribute('aria-label', 'Go to section ' + (i + 1));
    btn.addEventListener('click', () => {
      const wrapperTop = wrapperEl.getBoundingClientRect().top + window.scrollY;
      (window.smoothTo || ((t) => window.scrollTo({ top: t, behavior: 'smooth' })))(wrapperTop + i * SCROLL_PX);
    });
    dotsEl.appendChild(btn);
  });

  if (isMobile) {
    /* ══════════════════════════════════════════════════════════════
       MOBILE: 2D slot-machine (no preserve-3d — WebKit flattens it
       inside position:sticky, so 3D transforms don't work on phone)
       ══════════════════════════════════════════════════════════════
       All faces stack at the same position (top:50%, left:50%).
       We translateY each face by (i - currentIdx) × FACE_STEP so
       only the active face sits at centre. Faces above/below fade out.
    */
    // Disable 3D on the cylinder element entirely
    cylEl.style.transformStyle = 'flat';
    cylEl.style.transform      = 'none';
    cylEl.style.position       = 'absolute';
    cylEl.style.top            = '50%';
    cylEl.style.left           = '50%';
    cylEl.style.width          = '100%';
    cylEl.style.height         = '0';

    // Face slot height: enough separation so the adjacent face peeks in
    const FACE_STEP = 60; // px between face centres

    // Position all faces in a vertical strip centred on the anchor
    const faces = Array.from(cylEl.children);
    faces.forEach((li, i) => {
      li.style.position  = 'absolute';
      li.style.left      = '50%';
      li.style.top       = '0';
      li.style.transform = `translateX(-50%) translateY(${i * FACE_STEP}px)`;
      li.style.opacity   = i === 0 ? '1' : '0';
      li.style.transition = 'none'; // JS-driven only
    });

    let currentOffset = 0; // current translateY on cylinder (px)

    function getTargetOffset() {
      const rect    = wrapperEl.getBoundingClientRect();
      const scrolled = Math.max(0, -rect.top);
      const travel  = (N - 1) * SCROLL_PX;
      // targetIdx is fractional so lerp is smooth
      const targetIdx = Math.min(N - 1, scrolled / SCROLL_PX);
      return -targetIdx * FACE_STEP;
    }

    function animate2D() {
      const target = getTargetOffset();
      const diff   = target - currentOffset;
      currentOffset += diff * 0.18;
      if (Math.abs(diff) < 0.05) currentOffset = target;

      // Shift the whole cylinder strip up/down
      cylEl.style.transform = `translateX(-50%) translateY(calc(-50% + ${currentOffset}px))`;

      // Fade: active face = 1, neighbours = 0.15
      const fractionalIdx = -currentOffset / FACE_STEP;
      faces.forEach((li, i) => {
        const dist = Math.abs(i - fractionalIdx);
        // Sharp fade: fully visible at dist=0, invisible at dist≥0.6
        li.style.opacity = dist < 0.6 ? String(Math.max(0, 1 - dist * 1.5)) : '0';
      });

      // Update dots
      const activeIdx = Math.min(N - 1, Math.round(fractionalIdx));
      Array.from(dotsEl.children).forEach((d, i) =>
        d.classList.toggle('active', i === activeIdx));

      requestAnimationFrame(animate2D);
    }

    animate2D();
    console.log('[about-me] MOBILE 2D slot-machine: N=' + N + ' FACE_STEP=' + FACE_STEP + 'px SCROLL=' + SCROLL_PX + 'px/face');

  } else {
    /* ══════════════════════════════════════════════════════════
       DESKTOP / TABLET: original CSS 3D cylinder
       ══════════════════════════════════════════════════════════ */
    /* ── Apply perspective to anchor ── */
    anchorEl.style.perspective       = PERSP + 'px';
    anchorEl.style.perspectiveOrigin = '50% 0';

    /* ── Apply 3D transforms to each face ── */
    Array.from(cylEl.children).forEach((li, i) => {
      li.style.transform =
        `translateX(-50%) translateY(-50%) rotateX(${-i * STEP_DEG}deg) translateZ(${RADIUS}px)`;
    });

    /* ── RAF scroll → angle loop ── */
    let currentAngle = 0;

    function getTargetAngle() {
      const rect     = wrapperEl.getBoundingClientRect();
      const scrolled = Math.max(0, -rect.top);
      const travel   = (N - 1) * SCROLL_PX;
      return Math.min(1, scrolled / travel) * (N - 1) * STEP_DEG;
    }

    function animate() {
      const target = getTargetAngle();
      const diff   = target - currentAngle;
      currentAngle += diff * 0.12;
      if (Math.abs(diff) < 0.01) currentAngle = target;

      cylEl.style.transform = `rotateX(${currentAngle}deg)`;

      const activeIdx = Math.min(N - 1, Math.round(currentAngle / STEP_DEG));
      Array.from(dotsEl.children).forEach((d, i) =>
        d.classList.toggle('active', i === activeIdx));

      requestAnimationFrame(animate);
    }
    window.addEventListener('nav-jump', () => { currentAngle = getTargetAngle(); });   // menu jump: no spin through the lines

    animate();
    console.log('[about-me] DESKTOP 3D cylinder: N=' + N + ' STEP=' + STEP_DEG + '° R=' + RADIUS + 'px PERSP=' + PERSP + 'px SCROLL=' + SCROLL_PX + 'px/face');
  }
})();
})();