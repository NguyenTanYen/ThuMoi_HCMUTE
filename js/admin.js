(function () {
  var C = window.CONFIG;
  var KEY = "thiep_admin_token";
  var S = { token: Store.session.get(KEY), tab: "overview", filter: "pending", gq: "", gf: "all", data: null };
  var $ = function (id) { return document.getElementById(id); };
  function G() { return C.graduate; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toast(m) { var t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  function show(id) { ["a-login", "a-app"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); }
  function fmtDate(iso) { return iso ? new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : ""; }
  function ago(iso) {
    if (!iso) return ""; var s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return "vừa xong"; if (s < 3600) return Math.floor(s / 60) + " phút trước"; if (s < 86400) return Math.floor(s / 3600) + " giờ trước"; return Math.floor(s / 86400) + " ngày trước";
  }
  function randPw() { var a = "abcdefghjkmnpqrstuvwxyz23456789", s = ""; var r = crypto.getRandomValues(new Uint32Array(8)); for (var i = 0; i < 8; i++) s += a[r[i] % a.length]; return s; }
  function L(h) { return '<span class="l">' + (h || " ") + "</span>"; }
  function cap(x) { return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; }
  function callOf(a) { return (a.call || "bạn").trim(); }
  function selfOf(a) { return (a.self || "mình").trim(); }
  function callname(a) { var c = callOf(a), n = String(a.name || ""); return c === "bạn" || n.toLowerCase().indexOf(c + " ") === 0 ? n : c + " " + n; }
  function msgFill(m) { return String(m || "").replace(/\{you\}/g, "bạn").replace(/\{You\}/g, "Bạn").replace(/\{i\}/g, "mình").replace(/\{I\}/g, "Mình"); }
  var SELF_FOR = { "bạn": "mình", "cậu": "tớ", "ông": "tui", "bà": "tui", "anh": "em", "chị": "em", "thầy": "em", "cô": "em", "chú": "con", "bác": "con", "dì": "con", "em": "mình", "con": "mình" };
  var ST = { approved: "đã đăng", pending: "chờ duyệt", rejected: "cần viết lại", hidden: "đã ẩn" };
  var RS = { yes: "sẽ đến", maybe: "chưa chắc", no: "không đến" };
  var TABS = [
    { id: "overview", file: "tong-quan.md", icon: "md", ic: "M↓" },
    { id: "guests", file: "khach-moi.csv", icon: "json", ic: "≣" },
    { id: "wishes", file: "loi-chuc/", icon: "dir", ic: "▸" },
    { id: "photos", file: "anh/", icon: "dir", ic: "▸" },
    { id: "settings", file: "cai-dat.json", icon: "json", ic: "{}" },
    { id: "filter", file: "bo-loc.test.js", icon: "js", ic: "JS" }
  ];

  function renderLoginCode() {
    $("a-code").innerHTML = [
      L('<span class="c"># chỉ chủ thiệp mới vào được</span>'),
      L('<span class="k">$</span> sudo ./admin'),
      L(""),
      L('<span class="c"># quản lý:</span>'),
      L('<span class="c">#  - khách mời, xưng hô, ai đã mở thiệp</span>'),
      L('<span class="c">#  - lời chúc: duyệt, trả lời, yêu cầu sửa</span>'),
      L('<span class="c">#  - ảnh và người được xem</span>'),
      L('<span class="c">#  - ngày giờ, lịch trình, thư mời</span>'),
      L(""),
      L('<span class="s">[sudo] password for ' + esc(G().nickname.toLowerCase()) + ":</span>")
    ].join("");
  }
  if (API.isDemo) { $("a-hint").classList.remove("hidden"); $("sb-demo").classList.remove("hidden"); }

  $("a-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    try {
      var r = await API.call("adminLogin", { password: $("ap").value });
      S.token = r.token; Store.session.set(KEY, r.token); $("ap").value = ""; $("a-out").textContent = "";
      await load(); show("a-app");
    } catch (err) { $("a-out").textContent = "✗ " + err.message; }
  });
  $("a-logout").onclick = function () { Store.session.del(KEY); S.token = null; show("a-login"); };

  function nav() {
    var pend = S.data ? S.data.wishes.filter(function (w) { return w.status === "pending"; }).length : 0;
    var item = function (t) { return '<a href="#" data-tab="' + t.id + '" class="' + (S.tab === t.id ? "active" : "") + '"><span class="fi ' + t.icon + '">' + t.ic + "</span>" + t.file + (t.id === "wishes" && pend ? ' <span class="pill pending">' + pend + "</span>" : "") + "</a>"; };
    $("a-nav").innerHTML = TABS.map(function (t) { return "<li>" + item(t) + "</li>"; }).join("");
    $("a-tabs").innerHTML = TABS.map(item).join("");
    document.querySelectorAll("[data-tab]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); S.tab = a.dataset.tab; render(true); }; });
  }

  async function call(action, p) {
    try { return await API.call(action, Object.assign({ token: S.token }, p || {})); }
    catch (e) { if (/quyền admin/.test(e.message)) show("a-login"); toast(e.message); throw e; }
  }
  async function load() {
    S.data = await call("adminData");
    API.mergeConfig(C, S.data.config);
    if (!S.data.photoVis && C.event && C.event.endISO) {   // lần đầu: mặc định album tự mở sau lễ
      try { S.data.photoVis = (await call("adminSetPhotoVisibility", { mode: "after", showFrom: C.event.endISO })).photoVis; } catch (e) {}
    }
    render();
  }

  function head(title, sub, right) { return '<div class="a-head"><div><div class="sec-path">~/admin/<b>' + esc(TABS.filter(function (t) { return t.id === S.tab; })[0].file) + "</b></div><h1>" + esc(title) + "</h1>" + (sub ? '<div class="muted small" style="margin-top:4px">' + sub + "</div>" : "") + "</div>" + (right || "") + "</div>"; }

  function render(scrollTop) {
    var v = $("view"), d = S.data;
    if (!d) return;
    nav();
    var R = { overview: overview, wishes: wishes, guests: guests, photos: photos, settings: settings, filter: filterTest }[S.tab];
    v.innerHTML = R(d);
    bind();
    var seen = d.accounts.filter(function (a) { return Number(a.views) > 0; }).length;
    $("sb-left").textContent = d.accounts.length + " khách · " + seen + " đã mở thiệp · " + d.wishes.length + " lời chúc · " + d.photos.length + " ảnh";
    $("sb-right").textContent = API.isDemo ? "dữ liệu lưu trong trình duyệt" : "đồng bộ Google Sheets";
    if (scrollTop) window.scrollTo(0, 0);
  }

  // ----------------------------- tổng quan -----------------------------
  function overview(d) {
    var r = d.rsvps, n = d.accounts.length;
    var cnt = function (s) { return d.accounts.filter(function (a) { return r[a.username] && r[a.username].status === s; }).length; };
    var people = d.accounts.reduce(function (sum, a) { var x = r[a.username]; return sum + (x && x.status === "yes" ? 1 + (Number(x.guests) || 0) : 0); }, 0);
    var seen = d.accounts.filter(function (a) { return Number(a.views) > 0; }).length;
    var wc = function (s) { return d.wishes.filter(function (w) { return w.status === s; }).length; };
    var stats = [
      [n, "khách mời", ""], [seen + "/" + n, "đã mở thiệp", "blue"], [cnt("yes"), "sẽ đến", "green"], [people, "tổng người sẽ đến (kể cả đi cùng)", "green"],
      [d.accounts.filter(function (a) { return a.role === "early"; }).length, "đi sớm / trợ lý (" + firstTime("early") + ")", "navy"],
      [cnt("maybe"), "chưa chắc", "amber"], [cnt("no"), "không đến", "red"], [n - cnt("yes") - cnt("maybe") - cnt("no"), "chưa trả lời", "muted"], [wc("pending"), "lời chúc chờ duyệt", "amber"]
    ];
    // hoạt động gần đây
    var ev = [];
    d.accounts.forEach(function (a) { if (a.lastSeen) ev.push({ t: a.lastSeen, h: "<b>" + esc(callname(a)) + "</b> mở thiệp" + (Number(a.views) > 1 ? ' <span class="muted">(lần thứ ' + a.views + ")</span>" : "") }); });
    Object.keys(r).forEach(function (u) { var a = d.accounts.filter(function (x) { return x.username === u; })[0]; if (a) ev.push({ t: r[u].updatedAt, h: "<b>" + esc(callname(a)) + '</b> xác nhận <span class="pill ' + r[u].status + '">' + RS[r[u].status] + (r[u].guests ? " +" + r[u].guests : "") + "</span>" }); });
    d.wishes.forEach(function (w) { var wa = d.accounts.filter(function (x) { return x.username === w.username; })[0]; ev.push({ t: w.updatedAt, h: "<b>" + esc(wa ? callname(wa) : w.name) + '</b> gửi lời chúc <span class="pill ' + (w.status === "hidden" ? "hidden-s" : w.status) + '">' + ST[w.status] + "</span>" }); });
    ev.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    var coming = d.accounts.filter(function (a) { return r[a.username] && r[a.username].status === "yes"; });
    var notSeen = d.accounts.filter(function (a) { return !Number(a.views); });
    return head("Tổng quan", "Tình hình khách mời, lời chúc và hoạt động gần đây.") +
      '<div class="stats">' + stats.map(function (s) { return '<div class="card stat"><div class="n"' + (s[2] ? ' style="color:var(--' + s[2] + ')"' : "") + ">" + s[0] + '</div><div class="l">' + s[1] + "</div></div>"; }).join("") + "</div>" +
      '<div class="ov-grid">' +
      '<div class="card"><div class="card-h">hoạt động gần đây</div>' + (ev.length ? '<ul class="feed">' + ev.slice(0, 14).map(function (e) { return '<li><span class="when">' + ago(e.t) + "</span><span>" + e.h + "</span></li>"; }).join("") + "</ul>" : '<div class="empty" style="border:0">Chưa có hoạt động nào.</div>') + "</div>" +
      '<div><div class="card"><div class="card-h">sẽ đến (' + coming.length + " khách, " + people + ' người)</div><div class="code">' +
      (coming.length ? coming.map(function (a) { var x = r[a.username]; return L('<span class="s">✔</span> ' + esc(callname(a)) + (x.guests ? ' <span class="n">+' + x.guests + "</span>" : "") + (x.note ? '  <span class="c">// ' + esc(x.note) + "</span>" : "")); }).join("") : L('<span class="c">// chưa có ai xác nhận</span>')) + "</div></div>" +
      '<div class="card" style="margin-top:12px"><div class="card-h">chưa mở thiệp (' + notSeen.length + ")</div>" + (notSeen.length ? '<div class="pad" style="padding-top:8px"><div class="aud">' + notSeen.map(function (a) { return '<button class="chip" data-copy="' + esc(a.username) + '" title="Copy lời mời để nhắc">' + esc(callname(a)) + " ⧉</button>"; }).join("") + '</div><p class="muted small" style="margin:8px 0 0">Bấm tên để copy lại tin nhắn mời, gửi nhắc nhẹ.</p></div>' : '<div class="pad muted small" style="padding-top:8px">Ai cũng mở thiệp rồi 🎉</div>') + "</div></div>" +
      "</div>";
  }

  // ----------------------------- lời chúc -----------------------------
  function wishes(d) {
    var chips = ["pending", "approved", "rejected", "hidden", "all"].map(function (f) {
      var c = f === "all" ? d.wishes.length : d.wishes.filter(function (w) { return w.status === f; }).length;
      return '<button class="chip' + (S.filter === f ? " active" : "") + '" data-filter="' + f + '">' + (f === "all" ? "tất cả" : ST[f]) + " " + c + "</button>";
    }).join("");
    var list = d.wishes.filter(function (w) { return S.filter === "all" || w.status === S.filter; }).sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; });
    return head("Lời chúc", "Duyệt, ẩn, trả lời, hoặc gửi góp ý để khách viết lại. Khách thấy góp ý và câu trả lời khi mở thiệp.") +
      '<div class="toolbar">' + chips + "</div>" + (list.length ? list.map(wishRow).join("") : '<div class="empty">// không có lời chúc nào ở mục này</div>');
  }
  function wishRow(w) {
    var issues = (w.issues || []).map(function (i) { return "<li>" + esc(msgFill(i.msg)) + (i.words ? " → <b>" + esc(i.words.join(", ")) + "</b>" : "") + "</li>"; }).join("");
    return '<div class="card wrow" data-id="' + esc(w.id) + '"><div class="head"><div><b>' + esc(w.name) + '</b> <span class="muted mono small">@' + esc(w.username) + '</span></div><div class="actions"><span class="pill none">♥ ' + (w.likes || 0) + '</span><span class="pill ' + (w.status === "hidden" ? "hidden-s" : w.status) + '">' + ST[w.status] + "</span></div></div>" +
      '<div class="txt">' + esc(w.text) + "</div>" + (issues ? '<ul class="issue-list">' + issues + "</ul>" : "") +
      '<div class="meta">cập nhật ' + fmtDate(w.updatedAt) + "</div>" +
      '<div class="row-actions"><input class="tin" data-reply placeholder="Trả lời lời chúc (hiện cho khách và mọi người)" value="' + esc(w.reply || "") + '" /><button class="btn btn-ghost btn-sm" data-act="reply">' + (w.reply ? "Sửa trả lời" : "Trả lời") + "</button></div>" +
      '<div class="row-actions"><input class="tin" data-note placeholder="Góp ý cho khách (bắt buộc khi yêu cầu viết lại)" value="' + esc(w.adminNote || "") + '" />' +
      '<button class="btn btn-primary btn-sm" data-act="approved">Duyệt</button><button class="btn btn-red btn-sm" data-act="rejected">Yêu cầu viết lại</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="hidden">Ẩn</button><button class="btn btn-ghost btn-sm" data-act="delete">Xoá</button></div></div>';
  }

  // ----------------------------- khách mời -----------------------------
  function guestState(a, d) { var r = d.rsvps[a.username]; return { r: r, seen: Number(a.views) > 0 }; }
  function guests(d) {
    var q = S.gq.trim().toLowerCase();
    var F = { all: "tất cả", early: "đi sớm / trợ lý", unseen: "chưa mở thiệp", seen: "đã mở", yes: "sẽ đến", noreply: "chưa trả lời" };
    var match = function (a) {
      var st = guestState(a, d);
      if (q && (a.name + " " + a.username + " " + callname(a)).toLowerCase().indexOf(q) < 0) return false;
      return S.gf === "all" || (S.gf === "early" && a.role === "early") || (S.gf === "unseen" && !st.seen) || (S.gf === "seen" && st.seen) || (S.gf === "yes" && st.r && st.r.status === "yes") || (S.gf === "noreply" && !st.r);
    };
    var list = d.accounts.filter(match);
    var rows = list.map(function (a) {
      var r = d.rsvps[a.username], w = d.wishes.filter(function (x) { return x.username === a.username; })[0];
      var nph = d.photos.filter(function (p) { return Array.isArray(p.audience) && p.audience.indexOf(a.username) !== -1; }).length;
      return "<tr><td><b>" + esc(callname(a)) + "</b>" + (a.role === "early" ? ' <span class="pill early">đi sớm ' + esc(firstTime("early")) + "</span>" : "") + '<div class="muted small">gọi ' + esc(callOf(a)) + ", xưng " + esc(selfOf(a)) + "</div></td>" +
        '<td class="mono">' + esc(a.username) + '<div class="muted">' + esc(a.password) + "</div></td>" +
        '<td class="small">' + (Number(a.views) ? '<span class="pill yes">đã mở · ' + a.views + ' lần</span><div class="muted">' + ago(a.lastSeen) + "</div>" : '<span class="pill none">chưa mở</span>') + "</td>" +
        '<td><span class="pill ' + (r ? r.status : "none") + '">' + (r ? RS[r.status] + (r.guests ? " +" + r.guests : "") : "chưa trả lời") + "</span>" + (r && r.note ? '<div class="muted small">' + esc(r.note) + "</div>" : "") + "</td>" +
        '<td><span class="pill ' + (w ? (w.status === "hidden" ? "hidden-s" : w.status) : "none") + '">' + (w ? ST[w.status] : "chưa gửi") + "</span></td>" +
        '<td class="mono small">' + (nph ? nph + " riêng" : "—") + "</td>" +
        '<td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-copy="' + esc(a.username) + '">Copy lời mời</button> <button class="btn btn-ghost btn-sm" data-edit="' + esc(a.username) + '">Sửa</button> <button class="btn btn-ghost btn-sm" data-del="' + esc(a.username) + '">Xoá</button></td></tr>';
    }).join("");
    return head("Khách mời", "Mỗi khách một tài khoản. Cách xưng hô được dùng trên toàn bộ thiệp.",
      '<div class="actions"><button class="btn btn-ghost btn-sm" id="export-csv">Xuất CSV</button><button class="btn btn-ghost btn-sm" id="bulk-add">Thêm nhiều</button><button class="btn btn-primary btn-sm" id="add-guest">+ Thêm khách mời</button></div>') +
      '<div class="toolbar"><input class="tin" id="g-search" placeholder="Tìm theo tên hoặc username" value="' + esc(S.gq) + '" style="max-width:280px;padding:6px 10px" />' +
      Object.keys(F).map(function (k) { return '<button class="chip' + (S.gf === k ? " active" : "") + '" data-gf="' + k + '">' + F[k] + "</button>"; }).join("") +
      '<span class="muted small">' + list.length + "/" + d.accounts.length + "</span></div>" +
      '<div class="card tbl-wrap"><table class="tbl"><thead><tr><th>khách</th><th>tài khoản</th><th>mở thiệp</th><th>xác nhận</th><th>lời chúc</th><th>ảnh</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="empty" style="border:0">' + (d.accounts.length ? "Không có khách nào khớp bộ lọc." : "Chưa có khách mời nào. Bấm “Thêm khách mời” để bắt đầu.") + "</td></tr>") + "</tbody></table></div>";
  }
  function firstTime(role) { var sc = role === "early" && (C.event.scheduleEarly || []).length ? C.event.scheduleEarly : C.event.schedule; return sc && sc[0] ? sc[0].time : ""; }
  function inviteText(a) {
    var y = callOf(a), i = selfOf(a);
    return "Hi " + callname(a) + "! " + cap(i) + " tốt nghiệp rồi nè 🎓\n" + cap(i) + " gửi " + y + " thiệp mời nè, " + y + " mở ở đây nha:\n" + C.siteUrl +
      "\n\nusername: " + a.username + "\npassword: " + a.password + "\n\n" + (a.role === "early" ? "Hôm đó " + y + " tới sớm lúc " + firstTime("early") + " giúp " + i + " nha. " : "") + "Nhớ xác nhận tham dự và để lại lời chúc cho " + i + " nha 💙";
  }
  function copy(text, msg) {
    var done = function () { toast(msg || "Đã copy"); };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(done, fallback);
    fallback();
    function fallback() { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Không copy được, bôi đen để copy nha"); } ta.remove(); }
  }
  function modal(title, html) {
    $("modal-root").innerHTML = '<div class="modal-bg"><div class="win modal" role="dialog" aria-modal="true"><div class="win-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="win-tab">' + esc(title) + '</span></div><div class="body">' + html + "</div></div></div>";
    $("modal-root").querySelector(".modal-bg").onclick = function (e) { if (e.target === this) closeModal(); };
  }
  function closeModal() { $("modal-root").innerHTML = ""; }

  function editGuest(a) {
    var isNew = !a; a = a || { username: "", password: randPw(), name: "", call: "bạn", self: "mình", message: "", role: "guest" };
    modal(isNew ? "khach-moi.new" : "khach-moi/" + a.username,
      '<label>Tên hiển thị</label><input class="tin" id="g-name" value="' + esc(a.name) + '" placeholder="vd: Long" />' +
      '<div class="row2"><div><label>Gọi khách là</label><input class="tin" id="g-call" list="calls" value="' + esc(callOf(a)) + '" /></div>' +
      "<div><label>" + esc(G().nickname) + ' xưng là</label><input class="tin" id="g-self" list="selfs" value="' + esc(selfOf(a)) + '" /></div></div>' +
      '<datalist id="calls"><option>bạn</option><option>anh</option><option>chị</option><option>em</option><option>cậu</option><option>bà</option><option>ông</option><option>thầy</option><option>cô</option><option>chú</option><option>bác</option><option>dì</option></datalist>' +
      '<datalist id="selfs"><option>mình</option><option>em</option><option>tui</option><option>tớ</option><option>con</option><option>cháu</option><option>anh</option><option>chị</option></datalist>' +
      '<div class="copybox small" id="g-preview" style="margin-top:10px"></div>' +
      '<div class="row2"><div><label>username</label><input class="tin mono" id="g-user" value="' + esc(a.username) + '" placeholder="vd: long" /></div>' +
      '<div><label>password</label><div class="pw-wrap"><input class="tin mono" id="g-pass" value="' + esc(a.password) + '" /><button type="button" class="pw-toggle" id="g-rand">đổi</button></div></div></div>' +
      '<label>Lịch hẹn</label><div class="seg role-seg" role="group" id="g-role"><button type="button" data-role="guest" aria-pressed="' + (a.role !== "early") + '">khách · gặp sau lễ ' + esc(firstTime("guest")) + '</button><button type="button" data-role="early" aria-pressed="' + (a.role === "early") + '">đi sớm / trợ lý · ' + esc(firstTime("early")) + "</button></div>" +
      '<div class="err" id="g-out"></div><div class="actions" style="justify-content:flex-end"><button class="btn btn-ghost btn-sm" id="g-cancel">Huỷ</button><button class="btn btn-primary btn-sm" id="g-save">Lưu</button></div>');
    var userTouched = !isNew, selfTouched = !isNew;
    function preview() {
      var t = { name: $("g-name").value.trim() || "Tên", call: $("g-call").value, self: $("g-self").value };
      $("g-preview").textContent = "Xem trước: “Hello " + callname(t) + " 👋 … " + cap(selfOf(t)) + " muốn mời " + callOf(t) + " tới chung vui…”";
    }
    $("g-call").oninput = function () { var k = this.value.trim().toLowerCase(); if (!selfTouched && SELF_FOR[k]) $("g-self").value = SELF_FOR[k]; preview(); };
    $("g-self").oninput = function () { selfTouched = true; preview(); };
    $("g-user").oninput = function () { userTouched = true; };
    $("g-name").oninput = function () { if (!userTouched) $("g-user").value = Core.slug(this.value); preview(); };
    $("g-rand").onclick = function () { $("g-pass").value = randPw(); };
    $("g-cancel").onclick = closeModal;
    document.querySelectorAll("#g-role [data-role]").forEach(function (b) { b.onclick = function () { document.querySelectorAll("#g-role [data-role]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
    preview(); $("g-name").focus();
    $("g-save").onclick = async function () {
      var acc = { original: isNew ? "" : a.username, username: $("g-user").value.trim().toLowerCase(), password: $("g-pass").value.trim(), name: $("g-name").value.trim(),
        call: $("g-call").value.trim().toLowerCase() || "bạn", self: $("g-self").value.trim().toLowerCase() || "mình", message: "",
        role: document.querySelector('#g-role [aria-pressed="true"]').dataset.role };
      this.disabled = true;
      try {
        await API.call("adminSaveAccount", { token: S.token, account: acc });
        await load();
        modal("loi-moi.txt", '<p class="muted small" style="margin-top:0">Đã lưu. Gửi tin nhắn này cho ' + esc(callname(acc)) + " qua Zalo hoặc Messenger:</p><div class=\"copybox\">" + esc(inviteText(acc)) + '</div><div class="actions" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-ghost btn-sm" id="m-close">Đóng</button><button class="btn btn-primary btn-sm" id="m-copy">Copy</button></div>');
        $("m-close").onclick = closeModal; $("m-copy").onclick = function () { copy(inviteText(acc), "Đã copy lời mời"); };
      } catch (e) { $("g-out").textContent = "✗ " + e.message; this.disabled = false; }
    };
  }

  function bulkAdd() {
    modal("khach-moi.import",
      '<p class="muted small" style="margin-top:0">Mỗi dòng một khách, theo dạng <code>Tên | gọi là | xưng là | sớm</code>. Các cột sau có thể bỏ trống (mặc định “bạn / mình”, gặp sau lễ). Ghi <code>sớm</code> ở cột cuối cho người đi sớm / trợ lý. Username và mật khẩu được tạo tự động.</p>' +
      '<textarea class="ta mono" id="b-text" style="min-height:170px" placeholder="Minh Anh\nLong | anh | em\nThảo | chị | em\nTuấn | bạn | mình | sớm"></textarea>' +
      '<div class="err" id="b-out"></div><div class="actions" style="justify-content:flex-end"><button class="btn btn-ghost btn-sm" id="b-x">Huỷ</button><button class="btn btn-primary btn-sm" id="b-ok">Tạo tài khoản</button></div>');
    $("b-x").onclick = closeModal; $("b-text").focus();
    $("b-ok").onclick = async function () {
      var list = $("b-text").value.split(/\n/).map(function (l) { var c = l.split("|").map(function (x) { return x.trim(); }); return { name: c[0], call: c[1] || "", self: c[2] || (c[1] ? (SELF_FOR[c[1].toLowerCase()] || "") : ""), role: /^s[oớ]m|early|trợ lý/i.test(c[3] || "") ? "early" : "guest" }; }).filter(function (g) { return g.name; });
      if (!list.length) { $("b-out").textContent = "✗ Nhập ít nhất một tên nha"; return; }
      this.disabled = true;
      try {
        var r = await API.call("adminBulkAdd", { token: S.token, guests: list });
        await load();
        var all = r.created.map(inviteText).join("\n\n────────\n\n");
        modal("da-tao.txt", '<p class="muted small" style="margin-top:0">Đã tạo ' + r.created.length + ' tài khoản. Copy từng tin nhắn ở tab Khách mời, hoặc copy hết ở đây:</p><div class="copybox" style="max-height:300px;overflow:auto">' + esc(all) + '</div><div class="actions" style="justify-content:flex-end;margin-top:14px"><button class="btn btn-ghost btn-sm" id="m-close">Đóng</button><button class="btn btn-primary btn-sm" id="m-copy">Copy tất cả</button></div>');
        $("m-close").onclick = closeModal; $("m-copy").onclick = function () { copy(all, "Đã copy " + r.created.length + " lời mời"); };
      } catch (e) { $("b-out").textContent = "✗ " + e.message; this.disabled = false; }
    };
  }

  function exportCsv() {
    var d = S.data, q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [["ten", "lich_hen", "goi_la", "xung_la", "username", "password", "so_lan_mo_thiep", "lan_cuoi_mo", "xac_nhan", "di_cung", "ghi_chu", "loi_chuc", "trang_thai_loi_chuc", "tra_loi"]];
    d.accounts.forEach(function (a) {
      var r = d.rsvps[a.username], w = d.wishes.filter(function (x) { return x.username === a.username; })[0];
      rows.push([a.name, a.role === "early" ? "đi sớm " + firstTime("early") : "gặp sau lễ " + firstTime("guest"), callOf(a), selfOf(a), a.username, a.password, a.views || 0, a.lastSeen ? fmtDate(a.lastSeen) : "", r ? RS[r.status] : "", r ? r.guests || 0 : "", r ? r.note : "", w ? w.text : "", w ? ST[w.status] : "", w ? w.reply || "" : ""]);
    });
    var blob = new Blob(["﻿" + rows.map(function (r) { return r.map(q).join(","); }).join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "khach-moi-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("Đã xuất file CSV (mở được bằng Excel / Google Sheets)");
  }

  // ----------------------------- ảnh -----------------------------
  function photos(d) {
    var list = d.photos.slice().sort(function (a, b) { return (b.hero ? 1 : 0) - (a.hero ? 1 : 0) || (a.createdAt < b.createdAt ? 1 : -1); });
    var pv = d.photoVis || { mode: "after", showFrom: C.event.endISO };
    var open = pv.mode === "now" || (pv.mode === "after" && Date.now() >= Date.parse(pv.showFrom));
    var whenTxt = pv.showFrom ? new Date(pv.showFrom).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", hour12: false, timeZone: "Asia/Bangkok" }) : "";
    return head("Ảnh", "Tải ảnh của bạn lên, chọn ảnh đầu thiệp, và chọn ai được xem từng ảnh.") +
      '<div class="card pad vis-box"><div class="vis-row"><div><b>Khi nào khách thấy album?</b><div class="muted small">' +
        (open ? '<span class="pill yes">đang mở</span> khách đã xem được album.' : pv.mode === "hidden" ? '<span class="pill none">đang ẩn</span> khách không thấy mục ảnh.' : '<span class="pill pending">đang khoá</span> khách thấy ô khoá, album tự mở lúc <b>' + esc(whenTxt) + "</b>.") +
        ' Ảnh đầu thiệp luôn hiện.</div></div>' +
        '<div class="seg vis-seg" role="group" aria-label="Hiển thị album"><button type="button" data-vis="after" aria-pressed="' + (pv.mode === "after") + '">tự mở sau lễ</button><button type="button" data-vis="now" aria-pressed="' + (pv.mode === "now") + '">hiện ngay</button><button type="button" data-vis="hidden" aria-pressed="' + (pv.mode === "hidden") + '">ẩn</button></div></div>' +
        '<div class="vis-time' + (pv.mode === "after" ? "" : " hidden") + '"><label for="vis-from">mở album lúc (mặc định: giờ kết thúc buổi lễ)</label><div class="row2"><input class="tin" type="datetime-local" id="vis-from" value="' + esc(toLocal(pv.showFrom || C.event.endISO)) + '" /><button class="btn btn-primary btn-sm" id="vis-save">Lưu giờ mở</button></div></div>' +
      "</div>" +
      '<label class="drop" id="drop"><input type="file" id="ph-file" accept="image/*" multiple hidden /><b>+ Chọn ảnh hoặc kéo thả vào đây</b><p>Ảnh được thu nhỏ còn tối đa 1600px trước khi tải lên. Mặc định mọi khách đều xem được, chỉnh lại bên dưới.</p></label>' +
      '<div class="progress" id="ph-progress"></div>' +
      (list.length ? '<div class="ph-admin">' + list.map(photoCard).join("") + "</div>" : '<div class="empty" style="margin-top:14px">// chưa có ảnh nào</div>');
  }
  function photoCard(p) {
    var all = p.audience === "all", sel = Array.isArray(p.audience) ? p.audience : [];
    var people = S.data.accounts.map(function (a) { return '<label><input type="checkbox" data-aud="' + esc(a.username) + '"' + (sel.indexOf(a.username) !== -1 ? " checked" : "") + " />" + esc(callname(a)) + "</label>"; }).join("");
    return '<div class="card pa" data-pid="' + esc(p.id) + '"><div style="position:relative"><img loading="lazy" src="' + esc(p.url) + '" alt="" />' + (p.hero ? '<span class="hero-badge">ảnh đầu thiệp</span>' : "") + "</div>" +
      '<div class="body"><input class="tin" data-cap placeholder="Chú thích (tuỳ chọn)" value="' + esc(p.caption || "") + '" />' +
      '<div class="seg" role="group"><button type="button" data-mode="all" aria-pressed="' + all + '">mọi người</button><button type="button" data-mode="some" aria-pressed="' + !all + '">chỉ một số khách</button></div>' +
      '<div class="aud' + (all ? " hidden" : "") + '" data-people>' + (people || '<span class="muted small">Chưa có khách mời nào.</span>') + "</div>" +
      '<div class="actions"><button class="btn btn-primary btn-sm" data-save>Lưu</button><button class="btn btn-ghost btn-sm" data-hero>' + (p.hero ? "Bỏ ảnh đầu thiệp" : "Đặt làm ảnh đầu thiệp") + '</button><button class="btn btn-ghost btn-sm" data-delp>Xoá</button></div></div></div>';
  }
  function resize(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = API.isDemo ? 1000 : 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        var cv = document.createElement("canvas"); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        resolve(cv.toDataURL("image/jpeg", API.isDemo ? 0.78 : 0.86).split(",")[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Không đọc được ảnh " + file.name + " (thử chuyển sang JPG/PNG)")); };
      img.src = url;
    });
  }
  async function upload(files) {
    files = Array.from(files).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) return toast("Chọn file ảnh nha");
    var pg = $("ph-progress"), ok = 0;
    for (var i = 0; i < files.length; i++) {
      pg.textContent = "→ đang tải " + (i + 1) + "/" + files.length + ": " + files[i].name;
      try { var data = await resize(files[i]); await call("adminUploadPhoto", { name: files[i].name.replace(/\.\w+$/, ".jpg"), mime: "image/jpeg", data: data, caption: "", audience: "all" }); ok++; }
      catch (e) { pg.textContent = "✗ " + e.message; break; }
    }
    await load();
    toast("Đã tải lên " + ok + " ảnh");
  }

  // ----------------------------- cài đặt -----------------------------
  function toLocal(iso) { var d = new Date(iso); if (isNaN(d)) return ""; var v = new Date(d.getTime() + 7 * 36e5).toISOString(); return v.slice(0, 16); }
  function fromLocal(v) { return v ? v + ":00+07:00" : ""; }
  function lines(arr) { return esc((arr || []).join("\n")); }
  function settings() {
    var g = C.graduate, e = C.event, ct = C.contact, cp = C.campus || {};
    var f = function (id, label, val, attrs) { return '<div><label for="' + id + '">' + label + '</label><input class="tin" id="' + id + '" value="' + esc(val || "") + '" ' + (attrs || "") + " /></div>"; };
    return head("Cài đặt", "Sửa thông tin hiển thị trên thiệp. Lưu xong khách tải lại trang là thấy ngay, không cần sửa code.",
      '<button class="btn btn-primary btn-sm" id="cfg-save">Lưu cài đặt</button>') +
      '<div class="cfg">' +
      '<section class="card pad"><h3 class="cfg-h">Thông tin của bạn</h3><div class="cfg-grid">' +
        f("c-name", "họ tên", g.name) + f("c-nick", "tên ngắn (dùng trong thiệp)", g.nickname) + f("c-major", "ngành", g.major) + f("c-faculty", "khoa", g.faculty) + f("c-class", "khoá", g.classOf) + f("c-github", "github (tuỳ chọn)", g.github) +
      "</div></section>" +
      '<section class="card pad"><h3 class="cfg-h">Buổi lễ</h3><div class="cfg-grid">' +
        f("c-date", "ngày (chữ hiển thị)", e.dateText, 'placeholder="vd: Thứ Bảy, 22/01/2028"') + f("c-session", "buổi", e.session) +
        f("c-start", "bắt đầu (dùng cho đếm ngược)", toLocal(e.startISO), 'type="datetime-local"') + f("c-end", "kết thúc", toLocal(e.endISO), 'type="datetime-local"') +
        f("c-meet", "điểm hẹn", e.meetPoint) + f("c-venue", "địa điểm", e.venueName) + f("c-addr", "địa chỉ", e.address) + f("c-site", "link trang thiệp (để tạo tin nhắn mời)", C.siteUrl) +
      "</div>" +
      '<label style="margin-top:16px">lịch trình cho khách (gặp sau lễ)</label><div class="sched" id="sched">' + e.schedule.map(schedRow).join("") + '</div><button class="btn btn-ghost btn-sm" data-sadd="sched" style="margin-top:8px">+ Thêm mốc</button>' +
      '<label style="margin-top:16px">lịch trình cho người đi sớm / trợ lý</label><div class="sched" id="sched-early">' + (e.scheduleEarly || []).map(schedRow).join("") + '</div><button class="btn btn-ghost btn-sm" data-sadd="sched-early" style="margin-top:8px">+ Thêm mốc</button>' +
      "</section>" +
      '<section class="card pad"><h3 class="cfg-h">Nội dung thiệp</h3><p class="muted small" style="margin-top:0">Dùng <code>{callname}</code> (vd “anh Long”), <code>{you}</code>/<code>{You}</code> (cách gọi khách), <code>{i}</code>/<code>{I}</code> (cách bạn xưng), <code>{me}</code> (tên ngắn của bạn). Mỗi dòng là một dòng. Muốn in đậm thì bọc chữ trong <code>&lt;b&gt;…&lt;/b&gt;</code> (chỉ phần hướng dẫn đường đi).</p>' +
        '<label for="c-ms">các mốc 4 năm trên sơ đồ git (mỗi dòng: thời gian | nội dung; mốc cuối tự là ngày lễ)</label><textarea class="ta mono" id="c-ms" style="min-height:110px">' + esc((C.milestones || []).map(function (m) { return m.date + " | " + m.msg; }).join("\n")) + "</textarea>" +
        '<label for="c-letter">thư mở đầu</label><textarea class="ta mono" id="c-letter" style="min-height:170px">' + lines(C.openingLetter) + "</textarea>" +
        '<label for="c-notes">lưu ý cho khách</label><textarea class="ta" id="c-notes" style="min-height:100px">' + lines(C.notes) + "</textarea>" +
        '<div class="cfg-grid"><div><label for="c-walk">hướng dẫn đi bộ (sơ đồ 3D)</label><textarea class="ta" id="c-walk" style="min-height:130px">' + lines(cp.walkSteps) + "</textarea></div>" +
        '<div><label for="c-bike">hướng dẫn chạy xe máy (sơ đồ 3D)</label><textarea class="ta" id="c-bike" style="min-height:130px">' + lines(cp.bikeSteps) + "</textarea></div></div>" +
        '<label class="chkline"><input type="checkbox" id="c-wall"' + (C.showWishWall ? " checked" : "") + " /> hiện mục “Lời chúc từ mọi người” cho khách xem</label>" +
      "</section>" +
      '<section class="card pad"><h3 class="cfg-h">Liên hệ</h3><div class="cfg-grid">' +
        f("c-phone", "số điện thoại", ct.phone) + f("c-zalo", "link Zalo", ct.zalo, 'placeholder="https://zalo.me/09..."') + f("c-mess", "link Messenger", ct.messenger, 'placeholder="https://m.me/..."') +
      "</div></section>" +
      '<section class="card pad"><h3 class="cfg-h">Mật khẩu admin</h3><div class="cfg-grid">' +
        f("c-apw-old", "mật khẩu hiện tại", "", 'type="password" autocomplete="current-password"') + f("c-apw-new", "mật khẩu mới (tối thiểu 6 ký tự)", "", 'type="password" autocomplete="new-password"') +
      '</div><button class="btn btn-ghost btn-sm" id="apw-save" style="margin-top:12px">Đổi mật khẩu admin</button>' + (API.isDemo ? '<p class="muted small">Bản xem thử: mật khẩu chỉ đổi trong trình duyệt này.</p>' : "") + "</section>" +
      '<div class="actions" style="justify-content:flex-end"><button class="btn btn-ghost btn-sm" id="cfg-reset">Khôi phục mặc định</button><button class="btn btn-primary" id="cfg-save2">Lưu cài đặt</button></div>' +
      "</div>";
  }
  function schedRow(s) {
    s = s || { time: "", title: "", text: "" };
    return '<div class="sched-row"><input class="tin mono" data-s="time" placeholder="07:30" value="' + esc(s.time) + '" /><input class="tin" data-s="title" placeholder="tiêu đề" value="' + esc(s.title) + '" /><input class="tin" data-s="text" placeholder="mô tả" value="' + esc(s.text) + '" /><button class="btn btn-ghost btn-sm" data-srm aria-label="Xoá mốc">✕</button></div>';
  }
  function readSettings() {
    var v = function (id) { return $(id).value.trim(); };
    var arr = function (id) { return $(id).value.split("\n").map(function (x) { return x.replace(/\s+$/, ""); }); };
    var trimEnd = function (a) { while (a.length && !a[a.length - 1].trim()) a.pop(); return a; };
    var readSched = function (id) { return Array.from(document.querySelectorAll("#" + id + " .sched-row")).map(function (r) { return { time: r.querySelector('[data-s="time"]').value.trim(), title: r.querySelector('[data-s="title"]').value.trim(), text: r.querySelector('[data-s="text"]').value.trim() }; }).filter(function (s) { return s.time || s.title; }); };
    var sched = readSched("sched"), schedEarly = readSched("sched-early");
    if (!sched.length) throw new Error("Lịch trình cho khách cần ít nhất 1 mốc");
    if (!schedEarly.length) throw new Error("Lịch trình cho người đi sớm cần ít nhất 1 mốc");
    if (!v("c-nick") || !v("c-name")) throw new Error("Nhập họ tên và tên ngắn nha");
    if (!v("c-start")) throw new Error("Chọn giờ bắt đầu buổi lễ nha");
    if (v("c-end") && v("c-end") <= v("c-start")) throw new Error("Giờ kết thúc phải sau giờ bắt đầu");
    return {
      graduate: { name: v("c-name"), nickname: v("c-nick"), major: v("c-major"), faculty: v("c-faculty"), classOf: v("c-class"), github: v("c-github") },
      event: { dateText: v("c-date"), session: v("c-session"), startISO: fromLocal(v("c-start")), endISO: fromLocal(v("c-end")) || fromLocal(v("c-start")), meetPoint: v("c-meet"), venueName: v("c-venue"), address: v("c-addr"), schedule: sched, scheduleEarly: schedEarly },
      siteUrl: v("c-site"),
      milestones: arr("c-ms").filter(function (x) { return x.trim(); }).map(function (x) { var c = x.split("|"); return { date: c[0].trim(), msg: (c.slice(1).join("|") || "").trim() }; }).slice(0, 8),
      openingLetter: trimEnd(arr("c-letter")), notes: arr("c-notes").filter(function (x) { return x.trim(); }),
      campus: { walkSteps: arr("c-walk").filter(function (x) { return x.trim(); }), bikeSteps: arr("c-bike").filter(function (x) { return x.trim(); }) },
      contact: { phone: v("c-phone"), zalo: v("c-zalo"), messenger: v("c-mess") },
      showWishWall: $("c-wall").checked
    };
  }

  // ----------------------------- thử bộ lọc -----------------------------
  function filterTest() {
    return head("Thử bộ lọc", "Gõ thử một lời chúc để xem bộ kiểm duyệt tự động xử lý thế nào.") +
      '<div class="card pad"><textarea class="ta" id="ft" placeholder="Gõ thử một lời chúc..."></textarea><div id="ft-out"></div>' +
      '<p class="muted small" style="margin-bottom:0">Bộ lọc chặn từ tục (có dấu, không dấu, teencode kiểu d.m, vcl…), link, số điện thoại, viết hoa cả câu, spam ký tự và lời chúc quá ngắn. Từ dễ hiểu lầm (chết, rớt, thất nghiệp…) sẽ chờ bạn duyệt. Muốn thêm từ thì sửa trong <code>js/moderation.js</code> và <code>apps-script/Moderation.gs</code>.</p></div>';
  }

  // ----------------------------- sự kiện -----------------------------
  function bind() {
    var find = function (u) { return S.data.accounts.filter(function (a) { return a.username === u; })[0]; };
    document.querySelectorAll("[data-filter]").forEach(function (b) { b.onclick = function () { S.filter = b.dataset.filter; render(); }; });
    document.querySelectorAll(".wrow [data-act]").forEach(function (b) {
      b.onclick = async function () {
        var row = b.closest(".wrow"), id = row.dataset.id, act = b.dataset.act, note = row.querySelector("[data-note]").value.trim();
        try {
          if (act === "delete") { if (!(await askConfirm("Xoá lời chúc này?"))) return; await call("adminDeleteWish", { id: id }); toast("Đã xoá"); return load(); }
          if (act === "reply") { await call("adminSetWish", { id: id, reply: row.querySelector("[data-reply]").value.trim() }); toast("Đã lưu câu trả lời"); return load(); }
          if (act === "rejected" && !note) { row.querySelector("[data-note]").focus(); return toast("Viết góp ý để khách biết cần sửa gì nha"); }
          await call("adminSetWish", { id: id, status: act, adminNote: note });
          toast(act === "approved" ? "Đã duyệt" : act === "rejected" ? "Đã gửi yêu cầu viết lại" : "Đã ẩn");
          load();
        } catch (e) {}
      };
    });
    // khách
    var gs = $("g-search");
    if (gs) gs.oninput = function () { S.gq = gs.value; var pos = gs.selectionStart; render(); var n = $("g-search"); n.focus(); n.setSelectionRange(pos, pos); };
    document.querySelectorAll("[data-gf]").forEach(function (b) { b.onclick = function () { S.gf = b.dataset.gf; render(); }; });
    var add = $("add-guest"); if (add) add.onclick = function () { editGuest(null); };
    var bulk = $("bulk-add"); if (bulk) bulk.onclick = bulkAdd;
    var exp = $("export-csv"); if (exp) exp.onclick = exportCsv;
    document.querySelectorAll("[data-edit]").forEach(function (b) { b.onclick = function () { editGuest(find(b.dataset.edit)); }; });
    document.querySelectorAll("[data-copy]").forEach(function (b) { b.onclick = function () { copy(inviteText(find(b.dataset.copy)), "Đã copy lời mời"); }; });
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = async function () { if (!(await askConfirm("Xoá tài khoản " + b.dataset.del + " (kèm lời chúc và xác nhận)?"))) return; try { await call("adminDeleteAccount", { username: b.dataset.del }); toast("Đã xoá"); load(); } catch (e) {} };
    });
    // ảnh
    var fi = $("ph-file"), drop = $("drop");
    if (fi) {
      fi.onchange = function () { upload(fi.files); fi.value = ""; };
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
      drop.addEventListener("drop", function (e) { upload(e.dataTransfer.files); });
    }
    document.querySelectorAll(".pa").forEach(function (card) {
      var id = card.dataset.pid;
      card.querySelectorAll("[data-mode]").forEach(function (b) {
        b.onclick = function () {
          card.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          card.querySelector("[data-people]").classList.toggle("hidden", b.dataset.mode === "all");
        };
      });
      card.querySelector("[data-save]").onclick = async function () {
        var some = card.querySelector('[data-mode="some"]').getAttribute("aria-pressed") === "true";
        var who = Array.from(card.querySelectorAll("[data-aud]:checked")).map(function (x) { return x.dataset.aud; });
        if (some && !who.length) return toast("Chọn ít nhất một khách, hoặc chọn “mọi người”");
        try { await call("adminUpdatePhoto", { id: id, caption: card.querySelector("[data-cap]").value.trim(), audience: some ? who : "all" }); toast("Đã lưu ảnh"); load(); } catch (e) {}
      };
      card.querySelector("[data-hero]").onclick = async function () {
        var p = S.data.photos.filter(function (x) { return x.id === id; })[0];
        try { await call("adminUpdatePhoto", { id: id, hero: !p.hero }); toast(p.hero ? "Đã bỏ ảnh đầu thiệp" : "Đã đặt làm ảnh đầu thiệp"); load(); } catch (e) {}
      };
      card.querySelector("[data-delp]").onclick = async function () { if (!(await askConfirm("Xoá ảnh này?"))) return; try { await call("adminDeletePhoto", { id: id }); toast("Đã xoá ảnh"); load(); } catch (e) {} };
    });
    // album: khi nào khách thấy
    document.querySelectorAll("[data-vis]").forEach(function (b) {
      b.onclick = async function () {
        var mode = b.dataset.vis, from = $("vis-from") && $("vis-from").value ? fromLocal($("vis-from").value) : C.event.endISO;
        try { await call("adminSetPhotoVisibility", { mode: mode, showFrom: from }); toast(mode === "now" ? "Album đã mở cho khách" : mode === "hidden" ? "Đã ẩn album" : "Album sẽ tự mở sau lễ"); load(); } catch (e) {}
      };
    });
    if ($("vis-save")) $("vis-save").onclick = async function () {
      try { await call("adminSetPhotoVisibility", { mode: "after", showFrom: fromLocal($("vis-from").value) }); toast("Đã lưu giờ mở album"); load(); } catch (e) {}
    };
    // cài đặt
    if ($("cfg-save")) {
      var save = async function () {
        var cfg; try { cfg = readSettings(); } catch (e) { return toast(e.message); }
        try {
          await call("adminSaveConfig", { config: cfg });
          var pv = S.data.photoVis;   // album đang "tự mở sau lễ" theo giờ lễ cũ -> dời theo giờ lễ mới
          if (pv && pv.mode === "after" && cfg.event.endISO && Date.parse(pv.showFrom) === Date.parse(C.event.endISO)) await call("adminSetPhotoVisibility", { mode: "after", showFrom: cfg.event.endISO });
          toast("Đã lưu cài đặt"); load();
        } catch (e) {}
      };
      $("cfg-save").onclick = save; $("cfg-save2").onclick = save;
      var prevStart = $("c-start").value;
      $("c-start").onchange = function () {   // dời giờ kết thúc theo giờ bắt đầu
        var e = $("c-end"), ns = this.value; if (!ns) return;
        var dur = prevStart && e.value ? Date.parse(e.value) - Date.parse(prevStart) : 3 * 36e5;
        if (!(dur > 0)) dur = 3 * 36e5;
        var t = new Date(Date.parse(ns) + dur), pad = function (x) { return String(x).padStart(2, "0"); };
        e.value = t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()) + "T" + pad(t.getHours()) + ":" + pad(t.getMinutes());
        prevStart = ns;
      };
      document.querySelectorAll("[data-sadd]").forEach(function (b) { b.onclick = function () { $(b.dataset.sadd).insertAdjacentHTML("beforeend", schedRow()); bindSched(); }; });
      bindSched();
      $("cfg-reset").onclick = async function () {
        if (!(await askConfirm("Xoá hết cài đặt đã lưu và dùng lại giá trị mặc định?", "Khôi phục"))) return;
        try { await call("adminSaveConfig", { config: {} }); toast("Đã khôi phục mặc định, đang tải lại"); setTimeout(function () { location.reload(); }, 600); } catch (e) {}
      };
      $("apw-save").onclick = async function () {
        try { await call("adminChangePassword", { oldPassword: $("c-apw-old").value, newPassword: $("c-apw-new").value }); $("c-apw-old").value = $("c-apw-new").value = ""; toast("Đã đổi mật khẩu admin"); } catch (e) {}
      };
    }
    var ft = $("ft");
    if (ft) ft.oninput = function () {
      var r = Moderation.check(ft.value), cls = { approved: "ok", pending: "wait", rejected: "bad" }[r.status];
      var h = { approved: "✓ đạt: đăng ngay", pending: "! chờ bạn duyệt trước khi đăng", rejected: "✗ không đạt: khách phải viết lại" }[r.status];
      $("ft-out").innerHTML = ft.value.trim() ? '<div class="result ' + cls + '"><div class="h">' + h + "</div>" + (r.issues.length ? "<ul>" + r.issues.map(function (i) { return "<li>" + esc(msgFill(i.msg)) + (i.words ? " → <b>" + esc(i.words.join(", ")) + "</b>" : "") + "</li>"; }).join("") + "</ul>" : "") + "</div>" : "";
    };
  }
  function bindSched() { document.querySelectorAll("[data-srm]").forEach(function (b) { b.onclick = function () { b.closest(".sched-row").remove(); }; }); }

  (async function init() {
    try { var pc = await API.call("publicConfig", {}); API.mergeConfig(C, pc.config); } catch (e) {}
    renderLoginCode();
    if (!S.token) return show("a-login");
    try { await load(); show("a-app"); } catch (e) { show("a-login"); }
  })();
})();
