/* =====================================================================
 *  BACKEND MIỄN PHÍ: Google Sheets + Google Drive + Apps Script
 *
 *  Dự án Apps Script gồm 3 file (xem README.md):
 *    Code.gs        (file này: đọc/ghi Google Sheets, Drive, token)
 *    Core.gs        (chép y hệt từ js/core.js: toàn bộ nghiệp vụ)
 *    Moderation.gs  (chép y hệt từ js/moderation.js: kiểm duyệt lời chúc)
 *
 *  1) Sửa ADMIN_PASSWORD bên dưới, chạy hàm setup() một lần
 *  2) Triển khai -> Ứng dụng web (Execute as: Me, Who has access: Anyone)
 *  Ảnh tải lên được lưu vào thư mục "Thiep Tot Nghiep - Anh" trên Drive của bạn
 *  (chế độ ai có link mới xem được).
 * ===================================================================== */

var ADMIN_PASSWORD = "doi-mat-khau-admin-o-day"; // <-- ĐỔI TRƯỚC KHI CHẠY setup()

// Cột của từng bảng. Cột kiểu JSON được lưu dạng chữ JSON trong ô.
var TABLES = {
  accounts: { sheet: "Accounts", cols: ["username", "password", "name", "call", "self", "message", "createdAt", "firstSeen", "lastSeen", "views", "role"] },
  wishes: { sheet: "Wishes", cols: ["id", "username", "name", "text", "status", "issues", "adminNote", "reply", "repliedAt", "likes", "createdAt", "updatedAt"], json: ["issues", "likes"] },
  rsvps: { sheet: "RSVP", cols: ["username", "status", "guests", "note", "updatedAt"] },
  photos: { sheet: "Photos", cols: ["id", "fileId", "url", "caption", "audience", "hero", "createdAt"], json: ["audience"], bool: ["hero"] }
};
var SETTINGS_SHEET = "Settings";

// ----------------------------- cài đặt lần đầu -----------------------------
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABLES).forEach(function (k) {
    var T = TABLES[k], sh = ss.getSheetByName(T.sheet) || ss.insertSheet(T.sheet);
    sh.getRange(1, 1, 1, T.cols.length).setValues([T.cols]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:Z").setNumberFormat("@"); // giữ mọi thứ là chữ (tránh mất số 0 đầu mật khẩu)
  });
  var st = ss.getSheetByName(SETTINGS_SHEET) || ss.insertSheet(SETTINGS_SHEET);
  st.getRange(1, 1, 1, 2).setValues([["key", "value"]]).setFontWeight("bold");
  st.getRange("A:B").setNumberFormat("@");
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_PASSWORD")) props.setProperty("ADMIN_PASSWORD", ADMIN_PASSWORD);
  if (!props.getProperty("SECRET")) props.setProperty("SECRET", Utilities.getUuid() + Utilities.getUuid());
  photoFolder(); // tạo thư mục ảnh trên Drive (và xin quyền Drive)
  ["Sheet1", "Trang tính1"].forEach(function (n) { var s = ss.getSheetByName(n); if (s && ss.getSheets().length > 5) ss.deleteSheet(s); });
}

// Quên mật khẩu admin? Sửa ADMIN_PASSWORD ở trên rồi chạy hàm này.
function resetAdminPassword() { PropertiesService.getScriptProperties().setProperty("ADMIN_PASSWORD", ADMIN_PASSWORD); }

// ----------------------------- đọc / ghi Sheets -----------------------------
function loadDb() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), db = {};
  Object.keys(TABLES).forEach(function (k) {
    var T = TABLES[k], sh = ss.getSheetByName(T.sheet), last = sh.getLastRow();
    db[k] = last < 2 ? [] : sh.getRange(2, 1, last - 1, T.cols.length).getValues().map(function (row) {
      var o = {};
      T.cols.forEach(function (c, j) {
        var v = row[j] === null ? "" : String(row[j]);
        if ((T.json || []).indexOf(c) >= 0) { try { v = v ? JSON.parse(v) : (c === "audience" ? "all" : []); } catch (e) { v = c === "audience" ? "all" : []; } }
        if ((T.bool || []).indexOf(c) >= 0) v = v === "true" || v === "1";
        o[c] = v;
      });
      return o;
    }).filter(function (o) { return o[T.cols[0]]; });
  });
  db.settings = {};
  var st = ss.getSheetByName(SETTINGS_SHEET), n = st.getLastRow();
  if (n >= 2) st.getRange(2, 1, n - 1, 2).getValues().forEach(function (r) { try { db.settings[r[0]] = JSON.parse(r[1]); } catch (e) {} });
  return db;
}

function saveTables(db, dirty) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  dirty.forEach(function (k) {
    if (k === "settings") {
      var st = ss.getSheetByName(SETTINGS_SHEET);
      if (st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 2).clearContent();
      var rows = Object.keys(db.settings).filter(function (key) { return key !== "adminPassword"; }).map(function (key) { return [key, JSON.stringify(db.settings[key])]; });
      if (rows.length) st.getRange(2, 1, rows.length, 2).setValues(rows);
      return;
    }
    var T = TABLES[k]; if (!T) return;
    var sh = ss.getSheetByName(T.sheet);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, T.cols.length).clearContent();
    var data = db[k].map(function (o) {
      return T.cols.map(function (c) {
        var v = o[c];
        if ((T.json || []).indexOf(c) >= 0) return JSON.stringify(v === undefined ? (c === "audience" ? "all" : []) : v);
        if ((T.bool || []).indexOf(c) >= 0) return v ? "true" : "false";
        return v === undefined || v === null ? "" : String(v);
      });
    });
    if (data.length) sh.getRange(2, 1, data.length, T.cols.length).setValues(data);
  });
}

// ----------------------------- môi trường cho Core -----------------------------
function photoFolder() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty("PHOTO_FOLDER");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder("Thiep Tot Nghiep - Anh");
  props.setProperty("PHOTO_FOLDER", f.getId());
  return f;
}
function sign(s) {
  var sec = PropertiesService.getScriptProperties().getProperty("SECRET");
  return s + "." + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, sec)).replace(/=+$/, "");
}
function makeEnv() {
  var props = PropertiesService.getScriptProperties();
  return {
    now: function () { return new Date().toISOString(); },
    rand: function (n) { var a = "abcdefghjkmnpqrstuvwxyz23456789", s = ""; for (var i = 0; i < n; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; },
    sign: sign,
    verify: function (tk) { tk = String(tk || ""); var i = tk.lastIndexOf("."); if (i < 0) return null; var sub = tk.slice(0, i); return sign(sub) === tk ? sub : null; },
    adminPassword: function () { return props.getProperty("ADMIN_PASSWORD"); },
    setAdminPassword: function (pw) { props.setProperty("ADMIN_PASSWORD", pw); },
    savePhoto: function (name, mime, data) {
      var file = photoFolder().createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, name));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return { fileId: file.getId(), url: "https://drive.google.com/thumbnail?id=" + file.getId() + "&sz=w2000" };
    },
    deletePhoto: function (fileId) { DriveApp.getFileById(fileId).setTrashed(true); }
  };
}

// ----------------------------- web app -----------------------------
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return json({ ok: true, service: "thiep-tot-nghiep" }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    lock.waitLock(15000);
    var db = loadDb();
    var res = Core.handle(db, p.action, p, makeEnv());
    if (res.dirty.length) saveTables(db, res.dirty);
    return json(res.result);
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}
