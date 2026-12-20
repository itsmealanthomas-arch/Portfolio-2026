/* Banner photo: a liquid ripple with a colour split that follows the pointer and settles back.
   A transparent canvas over the video draws only the disturbed pixels, so the untouched
   picture is still the original video. */
(function () {
  const media = document.querySelector("#hero .hero__media");
  const video = document.getElementById("heroVideo");
  if (!media || !video) return;
  if (matchMedia("(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;

  const cv = document.createElement("canvas");
  cv.className = "hero__fx"; cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none";
  video.after(cv);
  const gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) { cv.remove(); return; }

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER,
    "attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }"));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D uImg, uFlow; uniform vec2 uView, uDraw, uOff; varying vec2 v;
    vec3 pick(vec2 px){ return texture2D(uImg, (px - uOff) / uDraw).rgb; }
    void main(){
      vec2 f = (texture2D(uFlow, v).rg - 0.5019608) * 2.0;
      float m = length(f);
      float a = smoothstep(0.01, 0.07, m);
      vec2 px = v * uView, d = f * min(uView.x, uView.y) * 0.018;
      vec3 c = vec3(pick(px - d * 1.3).r, pick(px - d).g, pick(px - d * 0.7).b);
      gl_FragColor = vec4(c * a, a);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(prog, n);
  gl.uniform1i(u("uImg"), 0); gl.uniform1i(u("uFlow"), 1);
  const tex = unit => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  };
  tex(0); tex(1);

  const poster = new Image(); poster.src = video.poster;

  /* coarse velocity field: the pointer pushes it, every frame it relaxes */
  const GW = 96, GH = 54;
  const field = new Float32Array(GW * GH * 2), bytes = new Uint8Array(GW * GH * 4);
  let px = null, py = null, raf = 0;

  function push(x, y, vx, vy, w, h) {
    const r = Math.max(70, w * 0.075);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const dx = (i + 0.5) / GW * w - x, dy = (j + 0.5) / GH * h - y;
      const q = 1 - (dx * dx + dy * dy) / (r * r);
      if (q <= 0) continue;
      const k = (j * GW + i) * 2, s = q * q;
      field[k]     += (vx - field[k]) * s;
      field[k + 1] += (vy - field[k + 1]) * s;
    }
  }

  function frame() {
    let peak = 0;
    for (let i = 0; i < GW * GH; i++) {
      const x = field[i * 2] *= 0.92, y = field[i * 2 + 1] *= 0.92;
      peak = Math.max(peak, Math.abs(x), Math.abs(y));
      bytes[i * 4] = Math.round(128 + x * 127); bytes[i * 4 + 1] = Math.round(128 + y * 127); bytes[i * 4 + 3] = 255;
    }
    const src = video.readyState >= 2 ? video : (poster.complete && poster.naturalWidth ? poster : null);
    if (peak < 0.012 || media.classList.contains("is-handed-off") || !src) {
      field.fill(0); cv.style.display = "none"; raf = 0; return;
    }
    const w = media.clientWidth, h = media.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    cv.style.display = "block";
    gl.viewport(0, 0, cv.width, cv.height);
    const sw = src.videoWidth || src.naturalWidth, sHt = src.videoHeight || src.naturalHeight;
    const s = Math.max(w / sw, h / sHt);                 // same crop as the video: cover, centred, top
    gl.uniform2f(u("uView"), w, h);
    gl.uniform2f(u("uDraw"), sw * s, sHt * s);
    gl.uniform2f(u("uOff"), (w - sw * s) / 2, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }

  addEventListener("mousemove", (e) => {
    if (media.classList.contains("is-handed-off") || innerWidth <= 1024) { px = null; return; }
    const r = media.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (px !== null) {
      const clip = v => Math.max(-1, Math.min(1, v / 60));
      push(x, y, clip(x - px), clip(y - py), r.width, r.height);
      if (!raf) raf = requestAnimationFrame(frame);
    }
    px = x; py = y;
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { px = null; });
})();
