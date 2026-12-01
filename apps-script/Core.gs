/* =====================================================================
 *  LÕI XỬ LÝ (dùng chung cho bản demo trong trình duyệt và Google Apps Script)
 *  -> Khi sửa file này, chép y hệt sang apps-script/Core.gs
 *
 *  db = { accounts: [], wishes: [], rsvps: [], photos: [], settings: {} }
 *  env = { now(), rand(n), sign(s), verify(token), adminPassword(), setAdminPassword(pw),
 *          savePhoto(name, mime, base64) -> { url, fileId }, deletePhoto(fileId) }
 *  Core.handle(db, action, payload, env) -> { result, dirty: ["accounts", ...] }
 * ===================================================================== */
var Core = (function () {
  var MAX_GUESTS = 10;
  var VIEW_GAP_MS = 30 * 60 * 1000;   // mở lại thiệp sau 30 phút mới tính thêm 1 lượt xem

  function fail(msg) { throw new Error(msg); }
  function norm(u) { return String(u || "").trim().toLowerCase(); }
  function find(arr, k, v) { for (var i = 0; i < arr.length; i++) if (arr[i][k] === v) return arr[i]; return null; }
  function str(v, max) { return String(v == null ? "" : v).trim().slice(0, max || 2000); }
  function isAll(a) { return a === "all" || !a || (Array.isArray(a) && !a.length && false); }
  function canSee(ph, u) { return ph.audience === "all" || (Array.isArray(ph.audience) && ph.audience.indexOf(u) !== -1); }

  // ----------------------------- phiên đăng nhập -----------------------------
  function guest(db, p, env) {
    var sub = env.verify(p.token);
    if (!sub || sub.indexOf("u:") !== 0) fail("Phiên đăng nhập hết hạn, bạn đăng nhập lại nha");
    var acc = find(db.accounts, "username", sub.slice(2));
    if (!acc) fail("Tài khoản không còn tồn tại, bạn đăng nhập lại nha");
    return acc;
  }
  function admin(p, env) { if (env.verify(p.token) !== "admin") fail("Không có quyền admin, bạn đăng nhập lại nha"); }

  function touch(acc, env, force) {
    var t = env.now(), last = acc.lastSeen ? Date.parse(acc.lastSeen) : 0;
    if (force || !last || Date.parse(t) - last > VIEW_GAP_MS) acc.views = (Number(acc.views) || 0) + 1;
    if (!acc.firstSeen) acc.firstSeen = t;
    acc.lastSeen = t;
  }

  // ----------------------------- dữ liệu trả về -----------------------------
  function publicConfig(db) {
    var c = db.settings.config || {};
    return { graduate: c.graduate || null, event: c.event ? { dateText: c.event.dateText } : null, contact: c.contact || null };
  }
  function wishForGuest(w) {
    if (!w) return null;
    return { id: w.id, text: w.text, status: w.status, issues: w.issues || [], adminNote: w.adminNote || "", reply: w.reply || "", repliedAt: w.repliedAt || "", likes: (w.likes || []).length, updatedAt: w.updatedAt };
  }
  // album ảnh: "after" = tự mở sau lễ (mặc định), "now" = hiện ngay, "hidden" = ẩn
  function photoVis(db) {
    var v = db.settings.photoVis || {}, c = db.settings.config || {};
    return { mode: v.mode || "after", showFrom: v.showFrom || (c.event && c.event.endISO) || "" };
  }
  function albumOpen(db, nowIso) {
    var v = photoVis(db);
    if (v.mode === "now") return true;
    if (v.mode === "hidden") return false;
    return !!v.showFrom && Date.parse(nowIso) >= Date.parse(v.showFrom);
  }
  function profile(db, acc, nowIso) {
    var w = find(db.wishes, "username", acc.username);
    var r = find(db.rsvps, "username", acc.username);
    var open = albumOpen(db, nowIso || new Date().toISOString());
    var photos = db.photos.filter(function (ph) { return ph.hero || (open && canSee(ph, acc.username)); }).map(function (ph) {
      return { id: ph.id, url: ph.url, caption: ph.caption || "", hero: !!ph.hero, personal: ph.audience !== "all", visible: canSee(ph, acc.username) };
    });
    return {
      username: acc.username, name: acc.name, call: acc.call || "bạn", self: acc.self || "mình", message: acc.message || "", role: acc.role === "early" ? "early" : "guest",
      photos: photos, album: { open: open, mode: photoVis(db).mode, showFrom: photoVis(db).showFrom, count: open ? 0 : db.photos.filter(function (ph) { return !ph.hero && canSee(ph, acc.username); }).length }, wish: wishForGuest(w),
      rsvp: r ? { status: r.status, guests: Number(r.guests) || 0, note: r.note || "", updatedAt: r.updatedAt } : null,
      config: db.settings.config || {}
    };
  }

  function validateAccount(db, a, original) {
    var u = norm(a.username);
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) fail("Tên đăng nhập 3–30 ký tự, chỉ gồm chữ không dấu, số và . _ -");
    if (!a.password || String(a.password).length < 4) fail("Mật khẩu tối thiểu 4 ký tự");
    if (!str(a.name)) fail("Nhập tên khách nha");
    var clash = find(db.accounts, "username", u);
    if (clash && u !== original) fail("Tên đăng nhập “" + u + "” đã có người dùng");
    return u;
  }
  function slug(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "khach";
  }
  function uniqueUsername(db, base) {
    var u = base.length < 3 ? base + "123".slice(base.length) : base, i = 2;
    while (find(db.accounts, "username", u)) u = base + i++;
    return u;
  }

  // ----------------------------- xử lý -----------------------------
  function handle(db, action, p, env) {
    var dirty = [], acc, w, r, ph, t = env.now();
    function mark() { for (var i = 0; i < arguments.length; i++) if (dirty.indexOf(arguments[i]) < 0) dirty.push(arguments[i]); }
    var out = (function () {
      switch (action) {
        // ======================= công khai =======================
        case "publicConfig":
          return { config: publicConfig(db) };

        // ======================= khách =======================
        case "login":
          acc = find(db.accounts, "username", norm(p.username));
          if (!acc || String(acc.password) !== String(p.password)) fail("Sai tên đăng nhập hoặc mật khẩu");
          touch(acc, env, true); mark("accounts");
          return { token: env.sign("u:" + acc.username), profile: profile(db, acc, t) };

        case "me":
          acc = guest(db, p, env); touch(acc, env, false); mark("accounts");
          return { profile: profile(db, acc, t) };

        case "rsvp":
          acc = guest(db, p, env);
          if (["yes", "no", "maybe"].indexOf(p.status) < 0) fail("Lựa chọn không hợp lệ");
          r = find(db.rsvps, "username", acc.username);
          if (!r) { r = { username: acc.username }; db.rsvps.push(r); }
          r.status = p.status;
          r.guests = p.status === "no" ? 0 : Math.max(0, Math.min(MAX_GUESTS, parseInt(p.guests, 10) || 0));
          r.note = str(p.note, 300); r.updatedAt = t; mark("rsvps");
          return { rsvp: { status: r.status, guests: r.guests, note: r.note, updatedAt: r.updatedAt } };

        case "submitWish":
          acc = guest(db, p, env);
          var check = Moderation.check(p.text);           // kiểm duyệt lại phía máy chủ
          if (check.status === "rejected") return { result: check, wish: null };
          w = find(db.wishes, "username", acc.username);
          if (!w) { w = { id: "w" + env.rand(10), username: acc.username, createdAt: t, likes: [] }; db.wishes.push(w); }
          w.name = acc.name; w.text = str(p.text, 800); w.status = check.status; w.issues = check.issues;
          w.adminNote = ""; w.updatedAt = t; mark("wishes");
          return { result: check, wish: wishForGuest(w) };

        case "deleteWish":
          acc = guest(db, p, env);
          db.wishes = db.wishes.filter(function (x) { return x.username !== acc.username; }); mark("wishes");
          return {};

        case "wall":
          acc = guest(db, p, env);
          return { wishes: db.wishes.filter(function (x) { return x.status === "approved"; }).map(function (x) {
            var likes = x.likes || [];
            return { id: x.id, name: x.name, text: x.text, updatedAt: x.updatedAt, reply: x.reply || "", likes: likes.length, liked: likes.indexOf(acc.username) >= 0, mine: x.username === acc.username };
          }) };

        case "likeWish":
          acc = guest(db, p, env);
          w = find(db.wishes, "id", p.id);
          if (!w || w.status !== "approved") fail("Không tìm thấy lời chúc");
          w.likes = w.likes || [];
          var i = w.likes.indexOf(acc.username);
          if (i >= 0) w.likes.splice(i, 1); else w.likes.push(acc.username);
          mark("wishes");
          return { likes: w.likes.length, liked: i < 0 };

        // ======================= admin =======================
        case "adminLogin":
          if (String(p.password) !== String(env.adminPassword())) fail("Sai mật khẩu admin");
          return { token: env.sign("admin") };

        case "adminChangePassword":
          admin(p, env);
          if (String(p.oldPassword) !== String(env.adminPassword())) fail("Mật khẩu admin hiện tại chưa đúng");
          if (!p.newPassword || String(p.newPassword).length < 6) fail("Mật khẩu admin mới tối thiểu 6 ký tự");
          env.setAdminPassword(String(p.newPassword)); mark("settings");
          return {};

        case "adminData":
          admin(p, env);
          var rs = {}; db.rsvps.forEach(function (x) { rs[x.username] = { status: x.status, guests: Number(x.guests) || 0, note: x.note || "", updatedAt: x.updatedAt }; });
          return { accounts: db.accounts, wishes: db.wishes.map(function (x) { var o = {}; for (var k in x) o[k] = x[k]; o.likes = (x.likes || []).length; return o; }),
            rsvps: rs, photos: db.photos, config: db.settings.config || {}, photoVis: db.settings.photoVis || null };

        case "adminSaveAccount":
          admin(p, env);
          var a = p.account || {}, orig = norm(a.original);
          var u = validateAccount(db, a, orig);
          acc = orig ? find(db.accounts, "username", orig) : null;
          if (orig && !acc) fail("Không tìm thấy khách cần sửa");
          if (acc && acc.username !== u) {         // đổi username: chuyển dữ liệu theo
            db.wishes.forEach(function (x) { if (x.username === acc.username) x.username = u; x.likes = (x.likes || []).map(function (l) { return l === acc.username ? u : l; }); });
            db.rsvps.forEach(function (x) { if (x.username === acc.username) x.username = u; });
            db.photos.forEach(function (x) { if (Array.isArray(x.audience)) x.audience = x.audience.map(function (l) { return l === acc.username ? u : l; }); });
            mark("wishes", "rsvps", "photos");
          }
          if (!acc) { acc = { createdAt: t, views: 0 }; db.accounts.push(acc); }
          acc.username = u; acc.password = String(a.password); acc.name = str(a.name, 60);
          acc.call = str(a.call || "bạn", 20).toLowerCase(); acc.self = str(a.self || "mình", 20).toLowerCase(); acc.message = str(a.message, 1000);
          acc.role = a.role === "early" ? "early" : "guest";
          db.wishes.forEach(function (x) { if (x.username === u) x.name = acc.name; });
          mark("accounts", "wishes");
          return { account: acc };

        case "adminBulkAdd":
          admin(p, env);
          var made = [];
          (p.guests || []).slice(0, 200).forEach(function (g) {
            var name = str(g.name, 60); if (!name) return;
            var nu = uniqueUsername(db, slug(name));
            var na = { username: nu, password: env.rand(6), name: name, call: str(g.call || "bạn", 20).toLowerCase(), self: str(g.self || "mình", 20).toLowerCase(), role: g.role === "early" ? "early" : "guest", message: "", createdAt: t, views: 0 };
            db.accounts.push(na); made.push(na);
          });
          if (!made.length) fail("Không có dòng nào hợp lệ");
          mark("accounts");
          return { created: made };

        case "adminDeleteAccount":
          admin(p, env);
          db.accounts = db.accounts.filter(function (x) { return x.username !== p.username; });
          db.wishes = db.wishes.filter(function (x) { return x.username !== p.username; });
          db.wishes.forEach(function (x) { x.likes = (x.likes || []).filter(function (l) { return l !== p.username; }); });
          db.rsvps = db.rsvps.filter(function (x) { return x.username !== p.username; });
          db.photos.forEach(function (x) { if (Array.isArray(x.audience)) x.audience = x.audience.filter(function (l) { return l !== p.username; }); });
          mark("accounts", "wishes", "rsvps", "photos");
          return {};

        case "adminSetWish":
          admin(p, env);
          w = find(db.wishes, "id", p.id);
          if (!w) fail("Không tìm thấy lời chúc");
          if (p.status !== undefined) {
            if (["approved", "pending", "rejected", "hidden"].indexOf(p.status) < 0) fail("Trạng thái không hợp lệ");
            if (p.status === "rejected" && !str(p.adminNote)) fail("Viết góp ý để khách biết cần sửa gì nha");
            w.status = p.status; w.adminNote = p.status === "rejected" ? str(p.adminNote, 500) : "";
          }
          if (p.reply !== undefined) { w.reply = str(p.reply, 800); w.repliedAt = w.reply ? t : ""; }
          w.updatedAt = w.updatedAt || t; mark("wishes");
          return {};

        case "adminDeleteWish":
          admin(p, env);
          db.wishes = db.wishes.filter(function (x) { return x.id !== p.id; }); mark("wishes");
          return {};

        case "adminUploadPhoto":
          admin(p, env);
          if (!/^image\//.test(p.mime || "")) fail("Chỉ nhận file ảnh");
          var saved = env.savePhoto(p.name || "anh.jpg", p.mime, p.data);
          ph = { id: "p" + env.rand(10), fileId: saved.fileId || "", url: saved.url, caption: str(p.caption, 200), audience: Array.isArray(p.audience) ? p.audience : "all", hero: false, createdAt: t };
          db.photos.push(ph); mark("photos");
          return { photo: ph };

        case "adminUpdatePhoto":
          admin(p, env);
          ph = find(db.photos, "id", p.id);
          if (!ph) fail("Không tìm thấy ảnh");
          if (p.caption !== undefined) ph.caption = str(p.caption, 200);
          if (p.audience !== undefined) ph.audience = Array.isArray(p.audience) && p.audience.length ? p.audience : "all";
          if (p.hero !== undefined) { if (p.hero) db.photos.forEach(function (x) { x.hero = false; }); ph.hero = !!p.hero; }
          mark("photos");
          return {};

        case "adminDeletePhoto":
          admin(p, env);
          ph = find(db.photos, "id", p.id);
          if (ph && ph.fileId) { try { env.deletePhoto(ph.fileId); } catch (e) {} }
          db.photos = db.photos.filter(function (x) { return x.id !== p.id; }); mark("photos");
          return {};

        case "adminSetPhotoVisibility":
          admin(p, env);
          if (["after", "now", "hidden"].indexOf(p.mode) < 0) fail("Lựa chọn không hợp lệ");
          if (p.mode === "after" && !(Date.parse(p.showFrom) > 0)) fail("Thiếu giờ mở album");
          db.settings.photoVis = { mode: p.mode, showFrom: p.mode === "after" ? new Date(p.showFrom).toISOString() : "" }; mark("settings");
          return { photoVis: db.settings.photoVis };

        case "adminSaveConfig":
          admin(p, env);
          if (!p.config || typeof p.config !== "object") fail("Cấu hình không hợp lệ");
          if (JSON.stringify(p.config).length > 40000) fail("Cấu hình quá dài");
          db.settings.config = p.config; mark("settings");
          return { config: db.settings.config };
      }
      fail("Hành động không hợp lệ");
    })();
    out.ok = true;
    return { result: out, dirty: dirty };
  }

  return { handle: handle, canSee: canSee, slug: slug };
})();
if (typeof module !== "undefined") module.exports = Core;
