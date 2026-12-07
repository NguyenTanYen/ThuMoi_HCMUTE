/* Hiệu ứng động: màn "merge" khi mở thiệp, pháo giấy ký tự code, ánh sáng theo chuột, thanh tiến trình cuộn.
   Tôn trọng prefers-reduced-motion: khi người dùng tắt chuyển động thì mọi hiệu ứng bị bỏ qua. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GLYPHS = ["{", "}", "</>", ";", "0", "1", "✓", "★", "=>", "()", "#", "+"];
  var COLORS = ["#B08A3E", "#D9B86A", "#0E1A45", "#2F4BA8", "#ffffff"];

  // ---------- pháo giấy (canvas dùng chung) ----------
  var cv, ctx, parts = [], raf = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function ensureCanvas() {
    if (cv) return;
    cv = document.createElement("canvas"); cv.className = "fx-canvas"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv); ctx = cv.getContext("2d"); size();
    window.addEventListener("resize", size);
  }
  function size() { if (!cv) return; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; }
  function loop() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) {
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 1;
      var a = Math.min(1, p.life / 40);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.t) { ctx.font = "600 " + p.s + "px 'JetBrains Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.t, 0, 0); }
      else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    });
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function burst(x, y, opt) {
    if (reduce) return;
    opt = opt || {}; ensureCanvas();
    var n = opt.count || 70, spread = opt.spread || 1, up = opt.up == null ? 1 : opt.up;
    for (var i = 0; i < n; i++) {
      var ang = opt.ring ? (i / n) * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1 * spread;
      var sp = (opt.speed || 9) * (0.45 + Math.random() * 0.75);
      var glyph = Math.random() < 0.55;
      parts.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * up, g: 0.22, drag: 0.985,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25, life: 90 + Math.random() * 70,
        s: glyph ? 12 + Math.random() * 10 : 7 + Math.random() * 7,
        t: glyph ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : null,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function burstFrom(el, opt) {
    if (!el) return; var r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, opt);
  }
  // mưa ký tự từ hai góc trên (dùng lúc merge xong)
  function cannons() {
    burst(innerWidth * 0.08, innerHeight * 0.95, { count: 60, speed: 15, spread: 0.45 });
    burst(innerWidth * 0.92, innerHeight * 0.95, { count: 60, speed: 15, spread: 0.45 });
  }

  // ---------- màn merge khi mở thiệp ----------
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function merge(o) {
    // o: { branch, nickname, from, to, done }
    if (reduce) { o.done(); return; }
    var skip = false, finished = false;
    var ov = document.createElement("div"); ov.className = "fx-merge"; ov.setAttribute("role", "status");
    ov.innerHTML =
      '<div class="fx-grid" aria-hidden="true"></div>' +
      '<div class="fx-term"><div class="fx-bar"><i></i><i></i><i></i><span>~/hcmute — zsh</span></div><div class="fx-lines" id="fx-lines"></div></div>' +
      '<div class="fx-big" aria-hidden="true"><div class="fx-badge">✓ Merged</div><div class="fx-name"></div><div class="fx-sub"></div></div>' +
      '<button type="button" class="fx-skip">bỏ qua ›</button>';
    document.body.appendChild(ov);
    document.body.classList.add("fx-lock");
    var lines = ov.querySelector("#fx-lines");
    function finish() {
      if (finished) return; finished = true;
      o.done();
      ov.classList.add("out");
      setTimeout(function () { ov.remove(); document.body.classList.remove("fx-lock"); }, 900);
    }
    ov.querySelector(".fx-skip").onclick = function () { skip = true; finish(); };
    function line(html, cls) { var d = document.createElement("div"); d.className = "fx-l " + (cls || ""); d.innerHTML = html; lines.appendChild(d); return d; }
    async function type(prefix, text) {
      var d = line('<span class="p">' + prefix + '</span> <span class="t"></span><span class="cur"></span>');
      var t = d.querySelector(".t");
      for (var i = 1; i <= text.length && !skip; i++) { t.textContent = text.slice(0, i); await wait(12 + Math.random() * 16); }
      d.querySelector(".cur").remove();
    }
    (async function run() {
      await wait(250);
      await type("$", "git checkout main"); if (skip) return;
      line("Switched to branch 'main'", "dim"); await wait(160);
      await type("$", "git merge " + o.branch + " --no-ff"); if (skip) return;
      var prog = line('<span class="dim">Merging</span> <span class="pb"><b></b></span> <span class="pc">0%</span>');
      var b = prog.querySelector(".pb b"), pc = prog.querySelector(".pc");
      var steps = 40;
      for (var i = 1; i <= steps && !skip; i++) {
        var pct = Math.round((i / steps) * 100);
        b.style.width = pct + "%"; pc.textContent = pct + "%";
        if (i % 8 === 0) line('<span class="add">+</span> ' + ["hoc-ky-" + (i / 8), "do-an.zip", "ky-niem/", "ban-be.json", "tuoi-tre.md"][(i / 8 - 1) % 5], "dim small");
        await wait(20);
      }
      if (skip) return;
      line('<span class="ok">✓</span> ' + (o.years || (o.to - o.from)) + " năm đại học · 1 tấm bằng · vô số kỷ niệm", "ok-l"); await wait(260);
      line('<span class="ok">✓</span> Merged pull request <b>#' + o.to + "</b>", "ok-l"); await wait(350);
      if (skip) return;
      ov.querySelector(".fx-name").textContent = o.nickname + " tốt nghiệp rồi!";
      ov.querySelector(".fx-sub").textContent = o.branch + " → main";
      ov.classList.add("big");
      await wait(380); cannons();
      await wait(1400);
      finish();
    })();
  }

  // ---------- ánh sáng theo chuột trên phần đầu + nghiêng thẻ sự kiện ----------
  function spotlight(el) {
    if (reduce || !el || !matchMedia("(hover: hover)").matches) return;
    if (el.classList.contains("fx-spot")) return;
    el.classList.add("fx-spot");
    var g = document.createElement("div"); g.className = "fx-glow"; g.setAttribute("aria-hidden", "true"); el.insertBefore(g, el.firstChild);
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      g.style.setProperty("--mx", (e.clientX - r.left) + "px");
      g.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }
  function tilt(el) {
    if (reduce || !el || !matchMedia("(hover: hover)").matches || el.classList.contains("fx-tilt")) return;
    el.classList.add("fx-tilt");
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = "perspective(900px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 7).toFixed(2) + "deg) translateY(-2px)";
      el.style.setProperty("--gx", ((x + 0.5) * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", function () { el.style.transform = ""; });
  }

  // ---------- thanh tiến trình cuộn kiểu "build" ----------
  var progEl;
  function scrollProgress() {
    if (progEl) return;
    progEl = document.createElement("div"); progEl.className = "fx-progress"; progEl.setAttribute("aria-hidden", "true");
    progEl.innerHTML = "<b></b>"; document.body.appendChild(progEl);
    var bar = progEl.firstChild, tick = false;
    function upd() {
      tick = false;
      var inv = document.getElementById("screen-invite");
      var on = inv && !inv.classList.contains("hidden");
      progEl.style.opacity = on ? 1 : 0;
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, scrollY / h) : 0) + ")";
    }
    addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd(); setInterval(upd, 1000);
  }

  window.FX = { burst: burst, burstFrom: burstFrom, cannons: cannons, merge: merge, spotlight: spotlight, tilt: tilt, scrollProgress: scrollProgress, reduce: reduce };
})();
