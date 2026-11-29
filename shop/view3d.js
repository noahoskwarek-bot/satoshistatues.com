// Shop 3D viewer (CSS 3D transforms, no libraries). Loaded lazily by /shop/shop.js when a .media[data-3d] box nears the viewport.
// Drag or swipe sideways to rotate (touch-action: pan-y keeps vertical page scrolling), flick for momentum, tap or press Flip
// to turn it over. It always comes to rest face-on. If anything fails to load, the static image stays.
// Tee faces: Printful's Comfort Colors 1717 Black (#1b1b1c) front/back templates with the live print files placed in Printful's
// 12x16 in print area, so the 3D shows what prints (not the styled shop JPG).
(function () {
  var BASE = "/shop/img/3d/";
  var CFG = {
    tee: { faces: ["tee-front.webp", "tee-back.webp"], edge: "tee-edge.webp", ratio: 714 / 820, depth: 6, step: 1.5, label: "Genesis Block tee", names: ["front", "back"] },
    card: { faces: ["card-front.webp", "card-back.webp"], edge: null, ratio: 480 / 672, depth: 1.5, step: 0.75, label: "printed card", names: ["front", "back"] }
  };
  var DEG_PER_PX = 0.6;

  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }

  function mount(host) {
    var kind = host.getAttribute("data-3d"), c = CFG[kind];
    if (!c || host.querySelector(".v3d")) return;
    var imgs = c.faces.map(function (f) { var i = new Image(); i.decoding = "async"; i.src = BASE + f; return i; });
    var pending = imgs.length + (c.edge ? 1 : 0), failed = false, edgeImg = null;
    function done() { if (--pending === 0 && !failed) build(); }
    function bad() { failed = true; }
    imgs.forEach(function (i) { i.onload = done; i.onerror = bad; });
    if (c.edge) { edgeImg = new Image(); edgeImg.src = BASE + c.edge; edgeImg.onload = done; edgeImg.onerror = bad; }

    function build() {
      var stage = el("div", "v3d"), scene = el("div", "v3d-scene", stage), shadow = el("div", "v3d-shadow", stage);
      stage.tabIndex = 0; stage.setAttribute("role", "group");
      stage.setAttribute("aria-label", "3D view of the " + c.label + ". Drag sideways to rotate, or press Enter or the Flip button to turn it over.");
      scene.style.setProperty("--r", String(c.ratio));
      var n = Math.round((c.depth * 2) / c.step), i, z;
      for (i = 0; i <= n; i++) {
        z = -c.depth + i * c.step;
        var s = c.edge ? el("img", "v3d-slice", scene) : el("div", "v3d-slice v3d-slice-card", scene);
        if (c.edge) { s.src = BASE + c.edge; s.alt = ""; s.draggable = false; }
        s.style.transform = "translateZ(" + z.toFixed(2) + "px)";
      }
      var sheens = [];
      c.faces.forEach(function (f, k) {
        var face = el("div", "v3d-face v3d-" + kind + " " + (k ? "back" : "front"), scene), im = el("img", "", face);
        im.src = BASE + f; im.alt = ""; im.draggable = false;
        if (kind === "card") sheens.push(el("span", "v3d-sheen", face));
        face.style.transform = (k ? "rotateY(180deg) " : "") + "translateZ(" + (c.depth + 0.4).toFixed(2) + "px)";
      });
      var ui = el("div", "v3d-ui"), hint = el("p", "v3d-hint", ui), flipBtn = el("button", "v3d-flip", ui), live = el("span", "sr-only", ui);
      hint.textContent = "Drag to rotate"; flipBtn.type = "button"; flipBtn.textContent = "↻ Flip"; live.setAttribute("role", "status");
      host.appendChild(stage); host.appendChild(ui); host.classList.add("is3d");

      var a = 0, v = 0, raf = 0, dragging = false, moved = false, sx = 0, sy = 0, lx = 0, lt = 0, sa = 0, t0 = 0, touched = false, lastFace = 0;
      function faceOf() { return ((Math.round(a / 180) % 2) + 2) % 2; }
      function paint() {
        scene.style.transform = "translate(-50%,-50%) rotateY(" + a.toFixed(2) + "deg)";
        var r = a * Math.PI / 180, cs = Math.abs(Math.cos(r)), sn = Math.sin(r);
        shadow.style.transform = "translateX(-50%) scaleX(" + (0.3 + 0.7 * cs).toFixed(3) + ")";
        if (sheens.length) { var p = (50 + 60 * sn).toFixed(1) + "%", o = (0.15 + 0.85 * Math.pow(Math.abs(sn), 0.7)).toFixed(3); sheens.forEach(function (e) { e.style.backgroundPosition = p + " 0"; e.style.opacity = o; }); }
        var f = faceOf(); if (f !== lastFace) { lastFace = f; live.textContent = "Showing the " + c.names[f]; }
      }
      function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
      function ease(to, ms, fn) {
        stop(); var from = a, start = null;
        (function step(t) { if (start === null) start = t; var p = Math.min(1, (t - start) / ms), k = fn(p); a = from + (to - from) * k; paint(); if (p < 1) raf = requestAnimationFrame(step); else raf = 0; })(performance.now());
      }
      var outCubic = function (p) { return 1 - Math.pow(1 - p, 3); }, inOut = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
      function settle() { ease(Math.round(a / 180) * 180, 280, outCubic); }
      function flip() { markTouched(); ease((Math.round(a / 180) + 1) * 180, 560, inOut); }
      function glide() {
        stop(); var last = performance.now();
        (function step(t) { var dt = Math.min(34, t - last); last = t; a += v * dt; v *= Math.exp(-dt / 240); paint(); if (Math.abs(v) < 0.012) { raf = 0; settle(); return; } raf = requestAnimationFrame(step); })(last);
      }
      function markTouched() { if (!touched) { touched = true; hint.style.opacity = "0"; } }

      stage.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        stop(); dragging = true; moved = false; sx = lx = e.clientX; sy = e.clientY; sa = a; lt = e.timeStamp; t0 = e.timeStamp; v = 0;
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      });
      stage.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var dx = e.clientX - sx;
        if (!moved && Math.abs(dx) < 4) return;
        if (!moved) { moved = true; markTouched(); stage.classList.add("drag"); }
        a = sa + dx * DEG_PER_PX;
        var dt = e.timeStamp - lt; if (dt > 0) v = 0.75 * v + 0.25 * ((e.clientX - lx) * DEG_PER_PX / dt);
        lx = e.clientX; lt = e.timeStamp; paint();
      });
      function release(e, cancelled) {
        if (!dragging) return; dragging = false; stage.classList.remove("drag");
        try { stage.releasePointerCapture(e.pointerId); } catch (x) {}
        if (!moved) { if (!cancelled && e.timeStamp - t0 < 400) flip(); return; }
        if (e.timeStamp - lt > 80) v = 0;
        if (Math.abs(v) > 0.03) glide(); else settle();
      }
      stage.addEventListener("pointerup", function (e) { release(e, false); });
      stage.addEventListener("pointercancel", function (e) { release(e, true); });
      stage.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); flip(); }
      });
      flipBtn.addEventListener("click", flip);
      paint();
      // one small turn so people see it moves, unless they already touched it
      setTimeout(function () {
        if (touched || dragging || raf) return;
        var from = 0, start = null;
        (function step(t) { if (touched || dragging) return; if (start === null) start = t; var p = Math.min(1, (t - start) / 1100); a = -22 * Math.sin(p * Math.PI); paint(); if (p < 1) raf = requestAnimationFrame(step); else { a = 0; raf = 0; paint(); } })(performance.now());
      }, 500);
      setTimeout(function () { markTouched(); }, 6500);
    }
  }
  window.ShopView3D = { mount: mount };
})();
