/* =====================================================================
 *  API: gọi Google Apps Script (CONFIG.apiUrl), hoặc chạy bản DEMO ngay
 *  trong trình duyệt (dữ liệu lưu localStorage) khi chưa có apiUrl.
 *  Cả hai đều dùng chung logic trong js/core.js.
 * ===================================================================== */
var API = (function () {
  var isDemo = !window.CONFIG.apiUrl;

  async function remote(action, payload) {
    var res;
    try {
      res = await fetch(window.CONFIG.apiUrl, { method: "POST", body: JSON.stringify(Object.assign({ action: action }, payload || {})) });
    } catch (e) { throw new Error("Không kết nối được máy chủ, kiểm tra mạng rồi thử lại nha"); }
    var data;
    try { data = await res.json(); } catch (e) { throw new Error("Máy chủ trả về lỗi, thử lại sau chút nha"); }
    if (!data.ok) throw new Error(data.error || "Có lỗi xảy ra");
    return data;
  }

  // ------------------------- DEMO (localStorage) -------------------------
  var KEY = "thiep_demo_db_v5";
  function iso(msAgo) { return new Date(Date.now() - (msAgo || 0)).toISOString(); }
  function demoPhotos(t) {
    function svg(bg, text, sub) {
      var x = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="' + bg + '"/>' +
        '<g fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2">' + Array.from({ length: 12 }, function (_, i) { return '<path d="M0 ' + (i * 80) + ' L1200 ' + (i * 80 + 300) + '"/>'; }).join("") + "</g>" +
        '<text x="600" y="430" text-anchor="middle" font-family="monospace" font-size="60" fill="#fff">' + text + '</text><text x="600" y="500" text-anchor="middle" font-family="monospace" font-size="30" fill="#fff" fill-opacity=".8">' + sub + "</text></svg>";
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x);
    }
    return [
      { id: "p1", url: svg("#1f4fe0", "anh-mau-1.jpg", "ảnh mẫu · mọi người xem được"), caption: "Ngày đầu nhập học", audience: "all", hero: false, createdAt: t },
      { id: "p2", url: svg("#0f7b5f", "anh-mau-2.jpg", "ảnh mẫu · chỉ minhanh thấy"), caption: "Nhóm đồ án tụi mình", audience: ["minhanh"], hero: false, createdAt: t },
      { id: "p3", url: svg("#d7263d", "anh-mau-3.jpg", "ảnh mẫu · chỉ anhlong thấy"), caption: "Hồi anh kèm em môn CTDL", audience: ["anhlong"], hero: false, createdAt: t }
    ];
  }
  function seed() {
    var t = iso();
    return {
      accounts: [
        { username: "minhanh", password: "123456", name: "Minh Anh", call: "bà", self: "tui", message: "Bốn năm qua cảm ơn bà đã chép bài giùm tui biết bao nhiêu lần. Ngày tui mặc áo cử nhân nhất định phải có bà!", createdAt: t, views: 0 },
        { username: "tuan", password: "tuan2027", name: "Tuấn", call: "bạn", self: "mình", role: "early", message: "Hôm đó nhờ bạn tới sớm làm trợ lý giữ đồ và chụp ảnh giùm mình nha!", createdAt: t, views: 3, firstSeen: iso(864e5), lastSeen: iso(36e5) },
        { username: "anhlong", password: "123456", name: "Long", call: "anh", self: "em", message: "Cảm ơn anh đã kèm em môn Cấu trúc dữ liệu hồi năm nhất, không có anh chắc em rớt rồi 😂", createdAt: t, views: 0 },
        { username: "chimai", password: "mai2027", name: "Mai", call: "chị", self: "em", message: "", createdAt: t, views: 1, firstSeen: iso(72e5), lastSeen: iso(72e5) }
      ],
      wishes: [
        { id: "w1", username: "tuan", name: "Tuấn", text: "Chúc mừng Yên ra trường nha! Nhớ dẫn tụi tui đi ăn lẩu ăn mừng đó 🎉", status: "approved", issues: [], adminNote: "", reply: "Chắc chắn rồi, lẩu Thái nha 🤝", repliedAt: iso(18e5), likes: ["chimai"], createdAt: iso(4e6), updatedAt: iso(4e6) },
        { id: "w2", username: "chimai", name: "Mai", text: "Chúc em ra trường đi làm thật vui, đừng để deadline làm mình chết mệt nha 😆", status: "pending", issues: [{ level: "pending", code: "sensitive", words: ["chết"], msg: "Có vài từ dễ bị hiểu là tiêu cực, nên lời chúc sẽ được xem trước rồi mới đăng." }], adminNote: "", reply: "", likes: [], createdAt: iso(7e6), updatedAt: iso(7e6) }
      ],
      rsvps: [
        { username: "tuan", status: "yes", guests: 1, note: "đi cùng bạn gái", updatedAt: iso(35e5) },
        { username: "chimai", status: "maybe", guests: 0, note: "", updatedAt: iso(7e6) }
      ],
      photos: demoPhotos(t),
      settings: { config: {}, adminPassword: "admin" }
    };
  }
  function load() { try { var d = JSON.parse(Store.local.get(KEY)); if (d) return d; } catch (e) {} return seed(); }
  function rand(n) { var a = "abcdefghjkmnpqrstuvwxyz23456789", s = "", r = crypto.getRandomValues(new Uint32Array(n)); for (var i = 0; i < n; i++) s += a[r[i] % a.length]; return s; }
  function demoEnv(db) {
    return {
      now: function () { return new Date().toISOString(); },
      rand: rand,
      sign: function (s) { return s + ".demo"; },
      verify: function (tk) { tk = String(tk || ""); return /\.demo$/.test(tk) ? tk.slice(0, -5) : null; },
      adminPassword: function () { return db.settings.adminPassword || "admin"; },
      setAdminPassword: function (pw) { db.settings.adminPassword = pw; },
      savePhoto: function (name, mime, data) { return { url: "data:" + mime + ";base64," + data, fileId: "" }; },
      deletePhoto: function () {}
    };
  }
  async function demo(action, p) {
    await new Promise(function (r) { setTimeout(r, 200); });
    var db = load();
    var res = Core.handle(db, action, p || {}, demoEnv(db));
    if (res.dirty.length) {
      try { Store.local.set(KEY, JSON.stringify(db)); }
      catch (e) { throw new Error("Bản xem thử hết chỗ lưu trong trình duyệt (thường do ảnh). Khi chạy thật với Google Drive thì không bị giới hạn này."); }
    }
    // trả về bản sao để không dính tham chiếu
    return JSON.parse(JSON.stringify(res.result));
  }

  // gộp cấu hình từ admin vào CONFIG (mảng thì thay hẳn)
  function mergeConfig(target, src) {
    if (!src || typeof src !== "object") return target;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === "object" && !Array.isArray(v) && target[k] && typeof target[k] === "object" && !Array.isArray(target[k])) mergeConfig(target[k], v);
      else if (v !== undefined && v !== null && v !== "") target[k] = v;
    });
    return target;
  }

  return {
    isDemo: isDemo,
    call: function (action, payload) { return isDemo ? demo(action, payload || {}) : remote(action, payload); },
    mergeConfig: mergeConfig,
    resetDemo: function () { Store.local.del(KEY); }
  };
})();
