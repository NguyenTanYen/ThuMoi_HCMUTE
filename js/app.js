(function () {
  var C = window.CONFIG, G = C.graduate, E = C.event;
  var TOKEN_KEY = "thiep_token";
  var S = { token: Store.local.get(TOKEN_KEY), profile: null, choice: null };
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----------------------------- helpers -----------------------------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function you() { return (S.profile && S.profile.call) || "bạn"; }
  function me() { return (S.profile && S.profile.self) || "mình"; }
  function callname() { var P = S.profile; if (!P) return "bạn"; var n = String(P.name || ""); return you() === "bạn" || n.toLowerCase().indexOf(you() + " ") === 0 ? n : you() + " " + n; }
  function fill(s) {
    return String(s || "").replace(/\{guest\}/g, S.profile ? S.profile.name : "bạn").replace(/\{callname\}/g, callname())
      .replace(/\{you\}/g, you()).replace(/\{You\}/g, cap(you())).replace(/\{i\}/g, me()).replace(/\{I\}/g, cap(me()))
      .replace(/\{me\}/g, G.nickname);
  }
  function sched() { return (S.profile && S.profile.role === "early" && (E.scheduleEarly || []).length) ? E.scheduleEarly : E.schedule; }
  function isoAt(time, plusMin) {   // ngày lễ + giờ hh:mm (giờ VN)
    var day = String(E.startISO).slice(0, 10), m = /^(\d{1,2}):(\d{2})/.exec(time || "") || [0, "07", "30"];
    var d = new Date(day + "T" + String(m[1]).padStart(2, "0") + ":" + m[2] + ":00+07:00");
    return new Date(d.getTime() + (plusMin || 0) * 6e4).toISOString();
  }
  function L(html, wrap) { return '<span class="l' + (wrap ? " wrap" : "") + '">' + (html || " ") + "</span>"; }
  function str(v) { return '<span class="s">"' + esc(v) + '"</span>'; }
  function show(id) { ["screen-login", "screen-letter", "screen-invite"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); window.scrollTo(0, 0); }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2800); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex(s, n) { return hash(s).toString(16).padStart(8, "0").slice(0, n || 7); }
  function highlight(text, words, cls) {
    var html = esc(text);
    (words || []).forEach(function (w) {
      var chars = Array.from(String(w).replace(/\s+/g, ""));
      if (!chars.length) return;
      var pat = chars.map(function (c) { return esc(c).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("[^\\p{L}\\p{N}]{0,3}");
      try { html = html.replace(new RegExp("(?<![\\p{L}])(" + pat + ")(?![\\p{L}])", "giu"), "\u0001$1\u0002"); } catch (e) {}
    });
    return html.replace(/\u0001/g, '<span class="flag ' + (cls || "") + '">').replace(/\u0002/g, "</span>");
  }
  var RSVP_TXT = { yes: "sẽ đến", maybe: "chưa chắc", no: "không đến được" };
  var WISH_TXT = { approved: "lời chúc đã đăng", pending: "lời chúc chờ duyệt", rejected: "lời chúc cần sửa", hidden: "đã gửi lời chúc" };

  // ----------------------------- 1. đăng nhập -----------------------------
  function renderLogin() {
  $("login-code").innerHTML = [
    L('<span class="c">// Bạn được mời review PR #2028 🎓</span>'),
    L('<span class="k">import</span> { invitation } <span class="k">from</span> <span class="s">"./' + esc(G.nickname.toLowerCase()) + '"</span>;'),
    L(""),
    L('<span class="k">const</span> event = {'),
    L("  name:  " + str("Lễ tốt nghiệp") + ","),
    L("  host:  " + str(G.name) + ","),
    L("  date:  " + str(E.dateText) + ","),
    L("  place: " + str("01 Võ Văn Ngân, Thủ Đức") + ","),
    L("};"),
    L(""),
    L('<span class="c">// nhập tài khoản để mở thiệp của bạn</span>'),
    L('<span class="k">await</span> invitation.<span class="f">open</span>(username, password);')
  ].join("");
  if (C.contact.zalo || C.contact.phone) $("login-foot").innerHTML = "Quên mật khẩu thì nhắn " + esc(G.nickname) + (C.contact.zalo ? ' qua <a href="' + esc(C.contact.zalo) + '" target="_blank" rel="noopener">Zalo</a>' : " (" + esc(C.contact.phone) + ")") + " nha.";
  }
  function applyConfig(cfg) { API.mergeConfig(C, cfg || {}); }
  if (API.isDemo) { $("demo-hint").classList.remove("hidden"); $("sb-demo").classList.remove("hidden"); }
  $("pw-toggle").onclick = function () { var p = $("p"), s = p.type === "password"; p.type = s ? "text" : "password"; this.textContent = s ? "ẩn" : "hiện"; };

  $("login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var out = $("login-out"), btn = $("login-btn");
    btn.disabled = true; btn.textContent = "Đang mở..."; out.textContent = "";
    try {
      var r = await API.call("login", { username: $("u").value, password: $("p").value });
      S.token = r.token; S.profile = r.profile; applyConfig(r.profile.config);
      Store.local.set(TOKEN_KEY, r.token);
      startLetter();
    } catch (err) {
      out.textContent = "✗ " + err.message;
    } finally { btn.disabled = false; btn.textContent = "Mở thiệp mời"; }
  });

  // ----------------------------- 2. thư mở đầu -----------------------------
  var typingTimer;
  function startLetter() {
    show("screen-letter");
    $("letter-title").textContent = "gui-" + S.profile.username + ".md";
    var lines = C.openingLetter.map(fill);
    lines.push("", "— " + G.nickname);
    var box = $("letter-code"), li = 0, ci = 0, cur = null;
    box.innerHTML = "";
    $("open-btn").classList.add("hidden"); $("skip-btn").classList.remove("hidden");
    function done() {
      clearTimeout(typingTimer);
      box.innerHTML = lines.map(function (t) { return L(esc(t), true); }).join("");
      $("skip-btn").classList.add("hidden"); $("open-btn").classList.remove("hidden"); $("open-btn").focus();
    }
    if (reduceMotion) return done();
    var caret = document.createElement("span"); caret.className = "caret";
    (function tick() {
      if (li >= lines.length) return done();
      if (!cur) { cur = document.createElement("span"); cur.className = "l wrap"; box.appendChild(cur); ci = 0; }
      var t = lines[li];
      if (ci < t.length) { cur.textContent = t.slice(0, ++ci); cur.appendChild(caret); typingTimer = setTimeout(tick, /[.,!?…]/.test(t[ci - 1]) ? 120 : 22); }
      else { if (!t.length) cur.innerHTML = " "; li++; cur = null; typingTimer = setTimeout(tick, 200); }
    })();
    $("skip-btn").onclick = done;
  }
  $("open-btn").addEventListener("click", function () { Store.session.set("thiep_letter_seen", "1"); renderInvite(); });

  // ----------------------------- 3. thiệp -----------------------------
  function renderInvite() {
    show("screen-invite");
    var P = S.profile;
    $("ex-avatar").textContent = P.name.charAt(0).toUpperCase();
    $("ex-name").textContent = callname();
    $("sb-who").textContent = G.nickname + " ♥ " + callname();

    // Pull request header
    $("pr-branch").textContent = G.nickname.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d") + "/dai-hoc → main";
    $("h-title").innerHTML = '<span class="dec" id="h-dec"></span><span class="sub-title"><span id="h-sub">Merge 4 năm đại học vào </span><span class="mono">main</span><span class="caret-b" aria-hidden="true"></span></span>';
    $("h-title").setAttribute("aria-label", G.nickname + " tốt nghiệp rồi!");
    $("h-lead").textContent = fill("{I} mời {callname} tới dự Lễ tốt nghiệp của {i}, " + E.dateText + " tại HCM-UTE. {You} là reviewer của PR này nha!");
    renderHeroOut();
    renderEventCard();
    drawGraph();

    // vé mời
    $("t-sub").textContent = fill("Thiệp riêng gửi {callname}.");
    $("t-intro").innerHTML = esc(fill("{I} rất vui được mời {you} tới dự Lễ tốt nghiệp của {i}. Có {you} thì ngày này mới trọn vẹn!"));
    var J = [
      ["khach_moi", callname()], ["su_kien", "Lễ tốt nghiệp của " + G.name], ["nganh", G.major + " · " + G.classOf],
      ["ngay", E.dateText], ["gio_hen", sched()[0].time + " · " + sched()[0].title.toLowerCase()],
      ["dia_diem", E.venueName], ["dia_chi", E.address], ["diem_hen", E.meetPoint]
    ];
    var A = function (h) { return '<span class="l add">' + h + "</span>"; };
    var lines = [A("{")].concat(J.map(function (kv) { return A('  <span class="k">"' + kv[0] + '"</span>: ' + str(kv[1]) + ","); }));
    lines.push(A('  <span class="k">"phai_den"</span>: <span class="n">true</span>  <span class="c">// ' + esc(fill("nhớ tới nha {you}")) + "</span>"));
    lines.push(A("}"));
    $("t-diffh").innerHTML = '<span class="mono">thiep-moi.json</span><span class="d-add">+' + lines.length + '</span><span class="d-del">−0</span><span class="d-bar">' + "<i></i>".repeat(5) + "</span>";
    $("t-json").innerHTML = lines.join("");

    // lịch trình
    $("s-sub").textContent = E.dateText + ", " + E.session.toLowerCase() + ".";
    var LV = ["start", "main", "party"];
    $("timeline").innerHTML = sched().map(function (s, i) {
      return '<li><span class="t">' + esc(s.time) + '</span><span class="lv ' + LV[i % 3] + '">' + LV[i % 3] + '</span><span class="msg"><b>' + esc(fill(s.title)) + "</b><span>" + esc(fill(s.text)) + "</span></span></li>";
    }).join("");
    $("cal-btn").href = calUrl();

    // đường đi
    // Bản đồ Google Maps nhúng. Trang đang chạy trong khung khác (vd bản xem thử) thường bị chặn nhúng,
    // khi đó hiện ô thay thế có địa chỉ và nút mở Google Maps.
    var framed = true; try { framed = window.top !== window.self; } catch (e) {}
    $("mf-open").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(E.mapQuery);
    $("mf-dir").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(E.mapQuery);
    if (framed) { $("map").remove ? $("map").remove() : null; $("map-fallback").classList.remove("hidden"); }
    else $("map").src = "https://www.google.com/maps?q=" + encodeURIComponent(E.mapQuery) + "&z=16&output=embed";
    $("dir-btn").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(E.mapQuery);
    $("d-venue").textContent = E.venueName; $("d-note").textContent = E.venueNote; $("d-addr").textContent = E.address;
    $("d-ways").innerHTML = C.directions.map(function (d) { return "<li><span>" + d.icon + "</span><div><b>" + esc(d.title) + "</b><span>" + esc(fill(d.text)) + "</span></div></li>"; }).join("");
    $("notes").innerHTML = C.notes.map(function (n) { return "<li>" + esc(fill(n)) + "</li>"; }).join("");
    var CP = C.campus || {};
    var stepHtml = function (arr) { return (arr || []).map(function (t) { return "<li><span>" + fill(t) + "</span></li>"; }).join(""); }; // config cho phép <b>
    $("steps-walk").innerHTML = stepHtml(CP.walkSteps);
    $("steps-bike").innerHTML = stepHtml(CP.bikeSteps);

    renderPhotos();

    // liên hệ
    var ct = ["<span>made with ♥ by " + esc(G.name) + "</span>"];
    if (C.contact.phone) ct.push('<a class="btn btn-ghost btn-sm" href="tel:' + esc(C.contact.phone) + '">gọi ' + esc(C.contact.phone) + "</a>");
    if (C.contact.zalo) ct.push('<a class="btn btn-ghost btn-sm" href="' + esc(C.contact.zalo) + '" target="_blank" rel="noopener">Zalo</a>');
    if (C.contact.messenger) ct.push('<a class="btn btn-ghost btn-sm" href="' + esc(C.contact.messenger) + '" target="_blank" rel="noopener">Messenger</a>');
    if (G.github) ct.push('<a class="btn btn-ghost btn-sm" href="' + esc(G.github) + '" target="_blank" rel="noopener">GitHub</a>');
    $("f-contact").innerHTML = ct.join("");

    $("q-title").textContent = fill("{You} có đến được không?");
    $("w-text").placeholder = fill("Viết vài dòng cho {me} nè...");
    initReply();
    $("wall-sec").classList.toggle("hidden", !C.showWishWall);
    loadWall();
    buildNav();
    startCountdown();
    setupMotion();
  }

  function calUrl() {
    var fmt = function (iso) { return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("Lễ tốt nghiệp của " + G.nickname + " 🎓") +
      "&dates=" + fmt(isoAt(sched()[0].time)) + "/" + fmt(isoAt(sched()[sched().length - 1].time, 90)) + "&location=" + encodeURIComponent(E.venueName + ", " + E.address) +
      "&details=" + encodeURIComponent(sched().map(function (x) { return x.time + " " + fill(x.title); }).join("\n") + "\nĐiểm hẹn: " + E.meetPoint + "\nThiệp: " + location.href.split("#")[0]);
  }
  function renderEventCard() {
    var d = new Date(E.startISO), opt = { timeZone: "Asia/Bangkok" };
    var day = d.toLocaleDateString("vi-VN", Object.assign({ day: "2-digit" }, opt));
    var mon = d.toLocaleDateString("vi-VN", Object.assign({ month: "2-digit" }, opt)), yr = d.toLocaleDateString("vi-VN", Object.assign({ year: "numeric" }, opt));
    var wd = (E.dateText.split(",")[0] || "").trim();
    var sc = sched(), first = sc[0] || { time: "", title: "" }, lunch = sc.filter(function (x) { return /tiệc|ăn/i.test(x.title); })[0];
    var hm = function (iso) { return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" }); };
    $("pr-card").innerHTML =
      '<div class="pc-date"><span class="pc-day">' + esc(day) + '</span><span class="pc-my"><b>tháng ' + esc(mon) + "</b>" + esc(yr) + "<i>" + esc(wd) + "</i></span></div>" +
      '<dl class="pc-rows">' +
        '<div><dt>hẹn gặp</dt><dd class="hl">' + esc(first.time) + " · " + esc(fill(first.title)) + "</dd></div>" +
        "<div><dt>buổi lễ</dt><dd>" + esc(hm(E.startISO)) + "–" + esc(hm(E.endISO)) + " · " + esc(E.session.toLowerCase()) + "</dd></div>" +
        (lunch ? "<div><dt>" + esc(lunch.title.toLowerCase()) + "</dt><dd>" + esc(lunch.time) + "</dd></div>" : "") +
        "<div><dt>địa điểm</dt><dd>HCM-UTE · " + esc(E.address.split(",")[0]) + "</dd></div>" +
        "<div><dt>điểm hẹn</dt><dd>" + esc(E.meetPoint) + "</dd></div>" +
      "</dl>" +
      '<div class="pc-cd" id="pc-cd" aria-live="off"></div>' +
      '<div class="pc-actions"><a class="btn btn-primary btn-sm" target="_blank" rel="noopener" href="' + esc(calUrl()) + '">Thêm vào lịch</a><a class="btn btn-ghost btn-sm" href="#campus">Chỉ đường trong trường</a></div>';
  }
  function avatar(name, cls) {
    var hue = hash(String(name)) % 360;
    return '<span class="av ' + (cls || "") + '" style="--h:' + hue + '" aria-hidden="true">' + esc(String(name).trim().charAt(0).toUpperCase()) + "</span>";
  }
  function renderHeroOut() {
    var P = S.profile, r = P.rsvp && P.rsvp.status;
    var st = {
      yes: ["ok", "✓ " + fill("{callname} đã approve: sẽ đến") + (P.rsvp && P.rsvp.guests ? " (+" + P.rsvp.guests + ")" : "")],
      maybe: ["wait", "💬 " + fill("{callname} để lại comment: chưa chắc")],
      no: ["info", "♥ " + fill("{callname} không đến được, nhưng vẫn ủng hộ")]
    }[r] || ["wait", "● " + fill("đang chờ {callname} review")];
    $("reviewer").innerHTML = '<span class="lbl-r">Reviewer</span>' + avatar(P.name) + '<span class="rv-st ' + st[0] + '">' + esc(st[1]) + "</span>";
    $("cta-review").textContent = r ? "Sửa review" : "Review ngay";
    var w = P.wish;
    $("pr-checks").textContent = "✓ 4 năm học  ✓ đồ án  " + (r ? "✓" : "○") + " reviewer  " + (w ? "✓" : "○") + " lời chúc";
  }

  // ----------------------------- sơ đồ git 4 năm -----------------------------
  var graphRO = null;
  function drawGraph() {
    var box = $("graph");
    var ms = (C.milestones || []).slice();
    var hero = (S.profile.photos || []).filter(function (p) { return p.hero; })[0];
    function paint() {
      var W = box.clientWidth; if (!W) return;
      var vertical = W < 640, n = ms.length;
      var nodes = [], lbl = "", svg = "", H;
      if (!vertical) {
        H = 250; var mainY = 196, brY = 74, x0 = 70, xEnd = W - 190, step = (xEnd - x0 - 60) / Math.max(n, 1);
        ms.forEach(function (m, i) { nodes.push({ x: x0 + 40 + step * i + step / 2, y: brY, m: m }); });
        var mx = W - 92;
        var path = "M 20 " + mainY + " C 50 " + mainY + ", 40 " + brY + ", " + (x0 + 20) + " " + brY + " L " + (nodes.length ? nodes[n - 1].x : x0) + " " + brY + " C " + (mx - 50) + " " + brY + ", " + (mx - 60) + " " + mainY + ", " + mx + " " + mainY;
        svg += '<line class="g-main" x1="0" y1="' + mainY + '" x2="' + W + '" y2="' + mainY + '"/>';
        svg += '<path class="g-br" d="' + path + '"/>';
        nodes.forEach(function (o, i) {
          svg += '<circle class="g-node" style="--d:' + (0.35 + i * 0.18) + 's" cx="' + o.x + '" cy="' + o.y + '" r="7"/>';
          lbl += '<div class="g-lbl" style="left:' + o.x + "px;top:" + (o.y + 16) + "px;--d:" + (0.35 + i * 0.18) + 's"><b>' + esc(o.m.date) + "</b>" + esc(o.m.msg) + "</div>";
        });
        lbl += '<div class="g-tag" style="left:' + mx + "px;top:" + (mainY - 84) + 'px"><span class="mono">v1.0.0-tot-nghiep</span>' + esc(E.dateText) + "</div>";
        lbl += mergeNode(mx, mainY, 64);
        lbl += '<div class="g-branch" style="left:' + (x0 + 26) + "px;top:" + (brY - 34) + 'px">' + esc($("pr-branch").textContent.split(" ")[0]) + '</div><div class="g-branch main" style="left:14px;top:' + (mainY + 12) + 'px">main</div>';
      } else {
        var top = 24, gap = 70, lx = 30, bx = 68;
        H = top + gap * (n + 1) + 70;
        ms.forEach(function (m, i) { nodes.push({ x: bx, y: top + 40 + gap * i, m: m }); });
        var my = top + 40 + gap * n + 20;
        svg += '<line class="g-main" x1="' + lx + '" y1="0" x2="' + lx + '" y2="' + H + '"/>';
        svg += '<path class="g-br" d="M ' + lx + " " + top + " C " + lx + " " + (top + 20) + ", " + bx + " " + (top + 10) + ", " + bx + " " + (top + 40) + " L " + bx + " " + (nodes.length ? nodes[n - 1].y : top + 40) + " C " + bx + " " + (my - 10) + ", " + lx + " " + (my - 30) + ", " + lx + " " + my + '"/>';
        nodes.forEach(function (o, i) {
          svg += '<circle class="g-node" style="--d:' + (0.3 + i * 0.15) + 's" cx="' + o.x + '" cy="' + o.y + '" r="7"/>';
          lbl += '<div class="g-lbl v" style="left:' + (o.x + 20) + "px;top:" + (o.y - 18) + "px;--d:" + (0.3 + i * 0.15) + 's"><b>' + esc(o.m.date) + "</b>" + esc(o.m.msg) + "</div>";
        });
        lbl += mergeNode(lx, my, 52);
        lbl += '<div class="g-tag v" style="left:' + (lx + 40) + "px;top:" + (my - 22) + 'px"><span class="mono">v1.0.0-tot-nghiep</span>' + esc(E.dateText) + "</div>";
      }
      box.style.height = H + "px";
      box.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + svg + "</svg>" + lbl;
      var br = box.querySelector(".g-br"); if (br && br.getTotalLength) br.style.setProperty("--len", Math.ceil(br.getTotalLength()));
      if (!box.dataset.played) { box.classList.add("play"); box.dataset.played = "1"; } else box.classList.add("done");
    }
    function mergeNode(x, y, size) {
      return '<div class="g-merge" style="left:' + x + "px;top:" + y + "px;width:" + size + "px;height:" + size + 'px">' +
        (hero ? '<img src="' + esc(hero.url) + '" alt="' + esc(G.name) + '" />' : "<span>🎓</span>") + "</div>";
    }
    paint();
    if (graphRO) graphRO.disconnect();
    if ("ResizeObserver" in window) { var lastW = 0; graphRO = new ResizeObserver(function () { if (box.clientWidth !== lastW) { lastW = box.clientWidth; paint(); } }); graphRO.observe(box); }
  }

  function diploma() {
    var W = 34, pad = function (s) { s = String(s); return s.length > W ? s.slice(0, W - 1) + "…" : s + " ".repeat(W - s.length); };
    var row = function (s, cls) { return "│  " + (cls ? '<span class="' + cls + '">' + esc(pad(s)) + "</span>" : esc(pad(s))) + "  │"; };
    var line = "─".repeat(W + 4);
    return '<pre class="diploma">$ cat bang-tot-nghiep.txt\n\n┌' + line + "┐\n" +
      row("BẰNG TỐT NGHIỆP") + "\n" + row("") + "\n" + row(G.name, "hl") + "\n" + row(G.major) + "\n" + row(G.faculty) + "\n" + row("Khoá " + G.classOf.replace(/^K/, "") ) + "\n" + row("") + "\n" +
      row("status: ✔ graduated", "ok") + "\n" + "└" + line + "┘</pre>";
  }



  var cdTimer;
  function startCountdown() {
    clearInterval(cdTimer);
    var sc = sched(), start = Date.parse(isoAt(sc[0].time)), end = Date.parse(isoAt(sc[sc.length - 1].time, 90));   // đếm ngược tới giờ hẹn của khách này
    function upd() {
      var now = Date.now(), d = start - now;
      if (d <= 0) { $("sb-count").textContent = $("pr-count").textContent = now < end ? "● đang merge (lễ đang diễn ra)" : "✓ merged, cảm ơn " + you(); return clearInterval(cdTimer); }
      var dd = Math.floor(d / 864e5), hh = Math.floor(d / 36e5) % 24, mm = Math.floor(d / 6e4) % 60, ss = Math.floor(d / 1e3) % 60;
      var hms = [hh, mm, ss].map(function (x) { return String(x).padStart(2, "0"); }).join(":");
      $("sb-count").textContent = "T-" + dd + " ngày " + hms;
      $("pr-count").innerHTML = 'merge sau <b class="mono">' + dd + " ngày " + hms + "</b>";
      var cd = $("pc-cd"); if (cd) cd.innerHTML = [[dd, "ngày"], [hh, "giờ"], [mm, "phút"], [ss, "giây"]].map(function (x) { return '<div><b>' + String(x[0]).padStart(2, "0") + "</b><span>" + x[1] + "</span></div>"; }).join("");
    }
    upd(); cdTimer = setInterval(upd, 1000);
  }

  // ----------------------------- hiệu ứng động (vibe code) -----------------------------
  var motionDone = false;
  function decode(el, text, ms) {
    var glyphs = "01{}[]<>/=+*#$%&;:_-~ABCDEFabcdef", chars = Array.from(text), t0 = performance.now();
    if (reduceMotion) { el.textContent = text; return; }
    (function frame(t) {
      var k = Math.min(1, (t - t0) / ms), out = "";
      chars.forEach(function (c, i) {
        var reveal = (i + 1) / chars.length;
        out += c === " " ? " " : (k >= reveal ? c : glyphs[(Math.random() * glyphs.length) | 0]);
      });
      el.textContent = out;
      if (k < 1) requestAnimationFrame(frame); else el.textContent = text;
    })(t0);
  }
  function typeInto(el, text, speed, done) {
    if (reduceMotion) { el.innerHTML = text; if (done) done(); return; }
    var plain = text.replace(/<[^>]+>/g, ""), i = 0, tagged = text;
    el.textContent = "";
    (function step() {
      i++; el.textContent = plain.slice(0, i);
      if (i < plain.length) setTimeout(step, speed); else { el.innerHTML = tagged; if (done) done(); }
    })();
  }
  function setupMotion() {
    decode($("h-dec"), G.nickname + " tốt nghiệp rồi!", 1100);
    if (motionDone) return; motionDone = true;
    // dòng code trôi mờ phía sau phần đầu
    var toks = ["npm run graduate", "git merge " + $("pr-branch").textContent.split(" ")[0], "while (!graduated) study();", "// TODO: ra trường ✓", "const k" + String(G.classOf).replace(/\D/g, "") + " = true;", "import { future } from 'hcmute';", "✓ build passed", "return success;", "deploy --env=doi", "{ }"];
    var cf = $("code-float");
    cf.innerHTML = toks.map(function (t, i) {
      var left = (i * 97) % 92 + 2, top = (i * 53) % 85 + 5, dur = 18 + (i * 7) % 14, del = -((i * 5) % dur);
      return '<span style="left:' + left + "%;top:" + top + "%;animation-duration:" + dur + "s;animation-delay:" + del + 's">' + esc(t) + "</span>";
    }).join("");
    if (!("IntersectionObserver" in window) || reduceMotion) { document.querySelectorAll(".sec").forEach(function (s) { s.classList.add("seen"); }); return; }
    // đường dẫn file tự gõ + nội dung chạy khi cuộn tới
    document.querySelectorAll(".sec").forEach(function (sec) {
      var p = sec.querySelector(".sec-path"); if (p && !p.dataset.full) { p.dataset.full = p.innerHTML; p.innerHTML = "&nbsp;"; }
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var sec = e.target; io.unobserve(sec);
        var p = sec.querySelector(".sec-path");
        if (p) typeInto(p, p.dataset.full, 14, function () { p.insertAdjacentHTML("beforeend", ' <span class="ok-tick">✓</span>'); });
        sec.classList.add("seen");
      });
    }, { threshold: 0.18 });
    document.querySelectorAll(".sec").forEach(function (s) { io.observe(s); });
  }

  // mục lục bên trái + tab trên điện thoại, đánh dấu mục đang xem
  function buildNav() {
    var secs = Array.from(document.querySelectorAll("#screen-invite [data-file]")).filter(function (s) { return !s.classList.contains("hidden"); });
    var item = function (s) { return '<a href="#' + s.id + '" data-for="' + s.id + '"><span class="fi ' + s.dataset.icon + '">' + ({ md: "M↓", json: "{}", log: "≡", d3: "3D", dir: "▸", form: "✎" }[s.dataset.icon] || "•") + "</span>" + esc(s.dataset.file) + "</a>"; };
    $("ex-list").innerHTML = secs.map(function (s) { return "<li>" + item(s) + "</li>"; }).join("");
    $("tabs-top").innerHTML = secs.map(item).join("");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        document.querySelectorAll("[data-for]").forEach(function (a) { a.classList.toggle("active", a.dataset.for === e.target.id); });
        var t = document.querySelector('#tabs-top [data-for="' + e.target.id + '"]'); if (t && t.scrollIntoView && innerWidth <= 900) t.parentNode.scrollLeft = t.offsetLeft - 20;
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    secs.forEach(function (s) { io.observe(s); });
  }

  // ----------------------------- ảnh -----------------------------
  var LB = { list: [], i: 0 };
  function renderPhotos() {
    var all = (S.profile.photos || []).filter(function (p) { return p.visible !== false && !p.hero; });
    var mine = all.filter(function (p) { return p.personal; }), common = all.filter(function (p) { return !p.personal; });
    var al = S.profile.album || { open: true };
    if (!al.open) {   // album chưa mở: chỉ hiện ô khoá (khi admin chọn "tự mở sau lễ")
      var show = al.mode === "after";
      $("photos").classList.toggle("hidden", !show);
      if (!show) return;
      var when = (al.showFrom || C.event.endISO) ? new Date(al.showFrom || C.event.endISO) : null;
      var whenTxt = when ? when.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" }) + ", " + when.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Bangkok" }) : "sau lễ";
      $("ph-sub").textContent = fill("Album sẽ mở sau buổi lễ. Quay lại xem ảnh {me} chụp cùng mọi người nha.");
      $("ph-body").innerHTML = '<div class="card locked"><div class="code">' +
        L('<span class="p">$</span> ls anh/') +
        L('<span class="n">🔒 Permission denied</span>: album đang khoá') +
        L('<span class="c">// tự mở lúc ' + esc(whenTxt) + "</span>") +
        (al.count ? L('<span class="c">// đang có ' + al.count + " ảnh chờ " + esc(you()) + "</span>") : "") +
        "</div></div>";
      LB.list = [];
      return;
    }
    $("photos").classList.toggle("hidden", !all.length);
    if (!all.length) return;
    $("ph-sub").textContent = mine.length ? fill("Có " + mine.length + " ảnh {me} gửi riêng cho {you} đó. Bấm vào ảnh để xem lớn.") : "Bấm vào ảnh để xem lớn.";
    var grid = function (arr, off) { return '<div class="ph-grid">' + arr.map(function (p, i) { return '<button type="button" class="ph" data-i="' + (off + i) + '"><img loading="lazy" src="' + esc(p.url) + '" alt="' + esc(p.caption || "Ảnh") + '" />' + (p.caption ? '<span class="cap">' + esc(p.caption) + "</span>" : "") + "</button>"; }).join("") + "</div>"; };
    LB.list = mine.concat(common);
    var h = "";
    if (mine.length) h += '<div class="ph-group"><div class="ph-head">rieng-cho-' + esc(S.profile.username) + '/ <span class="tag">chỉ ' + esc(you()) + " thấy</span></div>" + grid(mine, 0) + "</div>";
    if (common.length) h += '<div class="ph-group"><div class="ph-head">chung/</div>' + grid(common, mine.length) + "</div>";
    $("ph-body").innerHTML = h;
    document.querySelectorAll("#ph-body .ph").forEach(function (b) { b.onclick = function () { openLB(+b.dataset.i); }; });
  }
  function openLB(i) {
    LB.i = i;
    var root = $("lightbox-root");
    root.innerHTML = '<div class="lightbox" role="dialog" aria-modal="true" aria-label="Xem ảnh"><div class="lb-top"><span id="lb-count"></span><div class="actions"><a class="btn btn-ghost btn-sm" id="lb-dl" target="_blank" rel="noopener">Mở ảnh gốc</a><button class="btn btn-ghost btn-sm" id="lb-x">Đóng</button></div></div>' +
      '<div class="lb-stage"><button class="lb-nav prev" id="lb-p" aria-label="Ảnh trước">‹</button><img id="lb-img" alt="" /><button class="lb-nav next" id="lb-n" aria-label="Ảnh sau">›</button></div><div class="lb-cap" id="lb-cap"></div></div>';
    function paint() {
      var p = LB.list[LB.i];
      $("lb-img").src = p.url; $("lb-img").alt = p.caption || "Ảnh";
      $("lb-cap").textContent = p.caption || ""; $("lb-count").textContent = (LB.i + 1) + " / " + LB.list.length;
      $("lb-dl").href = p.url;
      $("lb-p").style.visibility = $("lb-n").style.visibility = LB.list.length > 1 ? "visible" : "hidden";
    }
    function step(d) { LB.i = (LB.i + d + LB.list.length) % LB.list.length; paint(); }
    function close() { root.innerHTML = ""; document.removeEventListener("keydown", key); document.body.style.overflow = ""; }
    function key(e) { if (e.key === "Escape") close(); if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }
    $("lb-x").onclick = close; $("lb-p").onclick = function () { step(-1); }; $("lb-n").onclick = function () { step(1); };
    root.querySelector(".lb-stage").onclick = function (e) { if (e.target === this) close(); };
    var sx = null; $("lb-img").addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    $("lb-img").addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); sx = null; });
    document.addEventListener("keydown", key); document.body.style.overflow = "hidden";
    paint(); $("lb-x").focus();
  }

  // ----------------------------- xác nhận + lời chúc -----------------------------
  var CHECKS = [
    { codes: ["empty", "short", "long"], label: "độ dài vừa đủ" },
    { codes: ["profanity"], soft: ["sensitive"], label: "ngôn từ lịch sự" },
    { codes: ["link"], label: "không chèn link" },
    { codes: ["phone"], label: "không ghi số điện thoại" },
    { codes: ["caps"], label: "không viết hoa cả câu" },
    { codes: ["spam"], label: "không spam ký tự" }
  ];
  function runChecks() {
    var t = $("w-text").value, blank = !t.trim();
    $("w-count").textContent = t.length + "/800";
    var r = Moderation.check(t), codes = r.issues.map(function (i) { return i.code; });
    var fails = 0;
    $("checks").innerHTML = CHECKS.map(function (c) {
      var fail = c.codes.some(function (x) { return codes.indexOf(x) !== -1; });
      var warn = (c.soft || []).some(function (x) { return codes.indexOf(x) !== -1; });
      if (!blank && fail) fails++;
      var cls = blank ? "" : fail ? "bad" : warn ? "wrn" : "ok";
      return '<div class="chk ' + cls + '"><span class="i">' + (blank ? "○" : fail ? "✗" : warn ? "!" : "✓") + "</span><span>" + c.label + "</span></div>";
    }).join("");
    $("sb-check").textContent = fails ? "✗ " + fails + " lỗi" : "✓ 0 lỗi";
    updateSendLabel();
    return r;
  }
  function updateSendLabel() {
    var hasText = !!$("w-text").value.trim();
    $("send-btn").textContent = S.choice && hasText ? "Gửi xác nhận & lời chúc" : S.choice ? "Gửi xác nhận" : hasText ? "Gửi lời chúc" : "Gửi";
    $("send-hint").textContent = S.choice || hasText ? "" : "Chọn ở bước 1 hoặc viết lời chúc để gửi.";
  }
  function setChoice(v) {
    S.choice = v;
    document.querySelectorAll(".choice").forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.v === v)); });
    var hint = {
      yes: fill("Yay! Hẹn gặp {callname} lúc " + sched()[0].time + ", " + E.meetPoint.toLowerCase() + ". Viết thêm lời chúc nữa thì {i} vui lắm."),
      maybe: fill("Không sao, {you} cứ sắp xếp rồi cập nhật lại sau. Gửi trước một lời chúc nha!"),
      no: fill("Tiếc ghê, nhưng không sao hết! Gửi {i} một lời chúc nha, {i} sẽ đọc từng chữ.")
    }[v];
    $("choice-hint").textContent = hint || ""; $("choice-hint").classList.toggle("hidden", !v);
    $("extra").classList.toggle("hidden", !(v === "yes" || v === "maybe"));
    $("wish-tag").textContent = v === "no" ? "(gửi " + me() + " một lời chúc nha)" : "(không bắt buộc)";
    updateSendLabel();
  }
  document.querySelectorAll(".choice").forEach(function (c) { c.addEventListener("click", function () { setChoice(c.dataset.v); }); });
  var chkTimer;
  $("w-text").addEventListener("input", function () { clearTimeout(chkTimer); chkTimer = setTimeout(runChecks, 120); });

  function resultBox(r, text) {
    var pick = function (code) { return (r.issues.filter(function (i) { return i.code === code; })[0] || {}).words || []; };
    if (r.status === "pending") return '<div class="result wait"><div class="h">! chờ ' + esc(G.nickname) + " xem trước khi đăng</div>" + esc(fill(r.issues[0].msg)) + '<div class="preview-text">' + highlight(text, pick("sensitive"), "soft") + "</div></div>";
    var hard = pick("profanity");
    return '<div class="result bad"><div class="h">✗ ' + esc(fill("chưa gửi được, {you} sửa lại giúp {i} nha")) + "</div><ul>" +
      r.issues.filter(function (i) { return i.level === "reject"; }).map(function (i) { return "<li>" + esc(fill(i.msg)) + "</li>"; }).join("") + "</ul>" +
      (hard.length ? '<div class="preview-text">' + highlight(text, hard) + "</div>" : "") + "</div>";
  }

  function initReply() {
    var P = S.profile, w = P.wish;
    $("w-text").value = w ? w.text : "";
    $("rsvp-note").value = P.rsvp ? P.rsvp.note || "" : "";
    $("rsvp-guests").value = String(P.rsvp ? P.rsvp.guests || 0 : 0);
    $("del-wish-btn").classList.toggle("hidden", !w);
    $("w-reply").innerHTML = replyBox(w);
    setChoice(P.rsvp ? P.rsvp.status : null);
    $("w-result").innerHTML = "";
    $("w-admin-note").innerHTML = w && w.status === "rejected"
      ? '<div class="admin-note"><div class="h">// review từ ' + esc(G.nickname) + "</div>" + esc(w.adminNote || fill("{You} sửa lại lời chúc giúp {i} nha.")) + "</div>" : "";
    runChecks();
    (P.rsvp || (w && w.status !== "rejected")) ? showDone() : showForm();
  }
  function replyBox(w) {
    return w && w.reply ? '<div class="reply-box"><div class="h">// ' + esc(G.nickname) + " trả lời " + esc(you()) + "</div>" + esc(w.reply) + "</div>" : "";
  }
  function showForm() { $("reply-form").classList.remove("hidden"); $("reply-done").classList.add("hidden"); }
  function showDone() {
    var P = S.profile, r = P.rsvp ? P.rsvp.status : null, w = P.wish;
    var conf = {
      yes: [fill("Hẹn gặp {callname} ở lễ nha!"), "Nhớ tới lúc " + sched()[0].time + ", " + E.meetPoint.toLowerCase() + "."],
      maybe: [fill("Mong là {you} sắp xếp được!"), "Chắc chắn rồi thì bấm “Sửa câu trả lời” để cập nhật nha."],
      no: [fill("Cảm ơn {callname} nhiều nha!"), fill("Không đến được cũng không sao, {i} vẫn nhận được tấm lòng của {you} rồi.")],
      none: ["Đã gửi lời chúc!", fill("Nếu đi được thì {you} xác nhận tham dự giúp {i} nha.")]
    }[r || "none"];
    var g = P.rsvp && P.rsvp.guests ? P.rsvp.guests : 0;
    var msg = [r ? "rsvp: " + r + (g ? " +" + g : "") : null, w ? "wish: " + (w.status === "hidden" ? "sent" : w.status) : null].filter(Boolean).join(", ");
    var verb = { yes: "đã approve", maybe: "đã comment", no: "không đến được nhưng đã gửi lời chúc", none: "đã comment" }[r || "none"];
    $("done-code").innerHTML = '<div class="event">' + avatar(P.name) + '<span><b>' + esc(callname()) + "</b> " + verb + ' <span class="mono muted">' + hex(P.username + msg) + "</span></span></div>";
    $("done-title").textContent = conf[0];
    var extra = w && w.status === "pending" ? " Lời chúc đang chờ " + G.nickname + " xem trước khi đăng." : w && w.status === "approved" ? " Lời chúc đã lên mục bên dưới." : "";
    $("done-text").textContent = conf[1] + extra;
    $("done-summary").innerHTML = (r ? '<span class="pill ' + r + '">' + RSVP_TXT[r] + (g ? " · đi cùng " + g + " người" : "") + "</span>" : '<span class="pill none">chưa xác nhận</span>') +
      (w ? '<span class="pill ' + (w.status === "hidden" ? "hidden-s" : w.status) + '">' + WISH_TXT[w.status] + "</span>" : '<span class="pill none">chưa gửi lời chúc</span>');
    $("done-reply").innerHTML = replyBox(w);
    $("reply-form").classList.add("hidden"); $("reply-done").classList.remove("hidden");
    renderHeroOut();
  }
  $("edit-btn").addEventListener("click", function () { showForm(); $("reply").scrollIntoView({ block: "start" }); });

  $("send-btn").addEventListener("click", async function () {
    var P = S.profile, text = $("w-text").value.trim(), b = this;
    if (!S.choice && !text) { toast("Chọn có đến được không, hoặc viết một lời chúc nha"); return; }
    var w = P.wish, unchanged = w && text === w.text;
    if (text && unchanged && w.status === "rejected") { $("w-result").innerHTML = '<div class="result bad"><div class="h">✗ lời chúc chưa thay đổi</div>' + esc(fill("{You} sửa lại theo góp ý ở trên rồi gửi nha.")) + "</div>"; return; }
    var local = text ? runChecks() : null;
    if (local && local.status === "rejected") { $("w-result").innerHTML = resultBox(local, text); return; }
    b.disabled = true; b.textContent = "Đang gửi...";
    try {
      if (S.choice) { var rr = await API.call("rsvp", { token: S.token, status: S.choice, guests: $("rsvp-guests").value, note: $("rsvp-note").value }); P.rsvp = rr.rsvp; }
      if (text && !unchanged) {
        var r = await API.call("submitWish", { token: S.token, text: text });
        if (r.result.status === "rejected") { $("w-result").innerHTML = resultBox(r.result, text); if (S.choice) toast("Đã lưu xác nhận, lời chúc cần sửa lại chút"); return; }
        P.wish = r.wish; $("w-admin-note").innerHTML = ""; $("del-wish-btn").classList.remove("hidden");
      }
      $("w-result").innerHTML = "";
      showDone();
      $("reply").scrollIntoView({ block: "start" });
      loadWall();
    } catch (e) { handleErr(e); } finally { b.disabled = false; updateSendLabel(); }
  });

  $("del-wish-btn").addEventListener("click", async function () {
    if (!(await askConfirm(fill("{You} chắc muốn xoá lời chúc này không?"), "Xoá lời chúc"))) return;
    try {
      await API.call("deleteWish", { token: S.token });
      S.profile.wish = null; $("w-text").value = ""; $("w-reply").innerHTML = ""; $("w-admin-note").innerHTML = ""; $("w-result").innerHTML = "";
      this.classList.add("hidden"); runChecks(); toast("Đã xoá lời chúc"); loadWall(); renderHeroOut();
    } catch (e) { handleErr(e); }
  });

  async function loadWall() {
    if (!C.showWishWall) return;
    try {
      var r = await API.call("wall", { token: S.token });
      var ws = r.wishes.sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; });
      $("wall").innerHTML = ws.length ? ws.map(function (w) {
        return '<div class="cmt">' + avatar(w.name) + '<div class="cmt-box"><div class="cmt-h"><b>' + esc(w.name) + "</b> đã chúc mừng · " + new Date(w.updatedAt).toLocaleDateString("vi-VN") + (w.mine ? '<span class="mine-tag">của ' + esc(you()) + "</span>" : "") + '</div><div class="cmt-b"><p>' + esc(w.text) + "</p>" +
          '<button class="like" data-like="' + esc(w.id) + '" aria-pressed="' + !!w.liked + '" aria-label="Thả tim">♥ <span>' + (w.likes || 0) + "</span></button></div>" +
          (w.reply ? '<div class="cmt-reply">' + avatar(G.nickname, "sm me") + "<div><b>" + esc(G.nickname) + "</b> trả lời<p>" + esc(w.reply) + "</p></div></div>" : "") + "</div></div>";
      }).join("") : '<div class="empty">' + esc(fill("// chưa có lời chúc nào, {you} viết lời chúc đầu tiên nha")) + "</div>";
      document.querySelectorAll("[data-like]").forEach(function (b) {
        b.onclick = async function () {
          b.disabled = true;
          try { var x = await API.call("likeWish", { token: S.token, id: b.dataset.like }); b.setAttribute("aria-pressed", String(x.liked)); b.querySelector("span").textContent = x.likes; }
          catch (e) { handleErr(e); } finally { b.disabled = false; }
        };
      });
    } catch (e) { $("wall").innerHTML = '<div class="empty">Chưa tải được lời chúc, thử tải lại trang nha.</div>'; }
  }

  // ----------------------------- phiên -----------------------------
  function handleErr(e) { if (/đăng nhập|Tài khoản/.test(e.message)) logout(); toast(e.message); }
  function logout() {
    Store.local.del(TOKEN_KEY); Store.session.del("thiep_letter_seen");
    S.token = null; S.profile = null; $("p").value = ""; $("login-out").textContent = "";
    show("screen-login");
  }
  document.querySelectorAll("[data-logout]").forEach(function (b) { b.addEventListener("click", logout); });
  (async function init() {
    if (!S.token) {
      try { var pc = await API.call("publicConfig", {}); applyConfig(pc.config); } catch (e) {}
      renderLogin(); return show("screen-login");
    }
    try {
      var r = await API.call("me", { token: S.token });
      S.profile = r.profile; applyConfig(r.profile.config); renderLogin();
      Store.session.get("thiep_letter_seen") ? renderInvite() : startLetter();
    } catch (e) { renderLogin(); logout(); }
  })();
})();
