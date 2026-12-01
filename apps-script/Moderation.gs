/* =====================================================================
 *  BỘ KIỂM DUYỆT LỜI CHÚC TỰ ĐỘNG
 *  File này dùng chung cho trình duyệt (kiểm tra ngay khi gõ) và cho
 *  Google Apps Script (kiểm tra lại phía máy chủ, không lách được).
 *  -> Khi sửa, nhớ chép lại nội dung sang apps-script/Moderation.gs
 *
 *  Thông báo có thể chứa {you}/{i}: trang web tự thay bằng cách xưng hô.
 *  Kết quả: approved (đăng luôn) | pending (chờ admin duyệt) | rejected (viết lại)
 * ===================================================================== */
var Moderation = (function () {
  // ---- Từ ngữ thô tục (có dấu, khớp nguyên từ) -> TỪ CHỐI
  var HARD_WORDS = ["địt", "đụ", "đéo", "đếch", "lồn", "buồi", "cặc", "cứt", "đĩ",
    "ngu", "chịch", "phò", "đần"];
  var HARD_PHRASES = ["khốn nạn", "mất dạy", "óc chó", "chó chết", "đồ chó", "thằng chó",
    "con chó", "mẹ mày", "bố mày", "đồ ngu", "ăn cứt", "đồ điên", "im mồm", "câm mồm",
    "cút đi", "đi chết", "chết đi", "biến đi", "vô học", "mặt dày", "đồ khùng"];

  // ---- Viết tắt / teencode / không dấu / tiếng Anh -> TỪ CHỐI
  var LOOSE_WORDS = ["dm", "dcm", "dkm", "dmm", "dcmm", "dmcs", "vcl", "vkl", "vl", "vcc",
    "clgt", "cmn", "cmm", "cl", "loz", "cak", "dit", "fuck", "fck", "fuk", "fk", "shit",
    "bitch", "dick", "pussy", "asshole", "wtf", "stfu", "motherfucker", "bastard", "cunt",
    "dume", "duma", "dmvl", "occho"];
  var LOOSE_PHRASES = ["dit me", "dit con me", "du ma", "du me", "me may", "oc cho",
    "mat day", "khon nan", "cho chet", "an cut", "do ngu", "thang ngu", "con di",
    "cai lon", "vai lon", "vai l", "vai cut", "dau buoi", "cut di", "chet di", "do cho"];

  // ---- Từ có thể mang ý tiêu cực/đùa quá trớn -> CHỜ ADMIN DUYỆT
  var SOFT_WORDS = ["chết", "tạch", "rớt", "trượt", "ế", "xui", "vãi", "điên", "ghét",
    "khùng", "thảm", "tệ", "dốt", "xấu", "béo", "mập", "lùn"];
  var SOFT_PHRASES = ["thất nghiệp", "đuổi việc", "ra đường", "thất bại", "nợ môn",
    "học lại", "thi lại", "ra trường muộn", "vô dụng", "ăn bám"];

  var LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };

  function lower(s) { return String(s || "").normalize("NFC").toLowerCase(); }
  function strip(s) {
    return lower(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
  }
  function tokensOf(s) { return s.split(/[^\p{L}\p{N}@$]+/u).filter(Boolean); }
  function deLeet(tok) {
    if (!/[a-z]/.test(tok)) return tok;               // giữ nguyên số thuần (vd 2027)
    return tok.replace(/[013457@$]/g, function (c) { return LEET[c]; });
  }
  function collapse(tok) { return tok.replace(/(.)\1+/g, "$1"); }
  function hasPhrase(spaced, phrase) { return spaced.indexOf(" " + phrase + " ") !== -1; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function findBad(text) {
    var hard = [], soft = [];
    // 1) có dấu
    var acc = tokensOf(lower(text));
    var accSpaced = " " + acc.join(" ") + " ";
    acc.forEach(function (t) {
      if (HARD_WORDS.indexOf(t) !== -1) hard.push(t);
      if (SOFT_WORDS.indexOf(t) !== -1) soft.push(t);
    });
    HARD_PHRASES.forEach(function (p) { if (hasPhrase(accSpaced, p)) hard.push(p); });
    SOFT_PHRASES.forEach(function (p) { if (hasPhrase(accSpaced, p)) soft.push(p); });

    // 2) không dấu + teencode + chữ cách nhau (d.m, v c l)
    var raw = tokensOf(lower(text));
    var loose = tokensOf(strip(text)).map(deLeet);
    var cands = [];
    loose.forEach(function (t, i) { cands.push({ t: t, src: raw[i] || t }); cands.push({ t: collapse(t), src: raw[i] || t }); });
    var run = [], runSrc = [];
    loose.concat([""]).forEach(function (t, i) {
      if (t.length === 1) { run.push(t); runSrc.push(raw[i]); }
      else { if (run.length > 1) cands.push({ t: run.join(""), src: runSrc.join(" ") }); run = []; runSrc = []; }
    });
    cands.forEach(function (c) { if (LOOSE_WORDS.indexOf(c.t) !== -1) hard.push(c.src); });
    var looseSpaced = " " + loose.join(" ") + " ";
    var looseSpacedC = " " + loose.map(collapse).join(" ") + " ";
    LOOSE_PHRASES.forEach(function (p) {
      if (hasPhrase(looseSpaced, p) || hasPhrase(looseSpacedC, p)) hard.push(p);
    });
    return { hard: uniq(hard), soft: uniq(soft) };
  }

  function check(text) {
    var t = String(text || "").trim();
    var issues = [];
    var words = t.split(/\s+/).filter(Boolean);
    var letters = (t.match(/\p{L}/gu) || []);
    var upper = letters.filter(function (c) { return c !== c.toLowerCase(); });

    if (!letters.length) {
      issues.push({ level: "reject", code: "empty", msg: "Lời chúc cần có chữ nha, không chỉ emoji hay ký tự 😅" });
    } else if (t.length < 15 || words.length < 4) {
      issues.push({ level: "reject", code: "short", msg: "Lời chúc hơi ngắn, {you} viết thêm vài chữ nữa nha 🥹" });
    }
    if (t.length > 800) issues.push({ level: "reject", code: "long", msg: "Lời chúc dài quá 800 ký tự, {you} rút gọn chút nha." });
    if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|vn|net|org|io|me|xyz|info|link|ly)\b)/i.test(t))
      issues.push({ level: "reject", code: "link", msg: "Lời chúc không được chèn đường link." });
    if (/(\+?84|0)[\s.\-]?\d([\s.\-]?\d){7,9}/.test(t))
      issues.push({ level: "reject", code: "phone", msg: "Đừng ghi số điện thoại vào lời chúc nha (sẽ hiện công khai)." });
    if (letters.length > 15 && upper.length / letters.length > 0.7)
      issues.push({ level: "reject", code: "caps", msg: "Viết hoa cả câu trông như đang hét á, {you} viết thường giúp {i} nha." });
    if (/(.)\1{6,}/u.test(t.replace(/\s/g, "")))
      issues.push({ level: "reject", code: "spam", msg: "Có ký tự lặp lại quá nhiều, trông giống spam." });

    var bad = findBad(t);
    if (bad.hard.length)
      issues.push({ level: "reject", code: "profanity", words: bad.hard,
        msg: "Lời chúc có từ ngữ chưa phù hợp, {you} viết lại giúp {i} nha 🙏" });
    if (bad.soft.length)
      issues.push({ level: "pending", code: "sensitive", words: bad.soft,
        msg: "Có vài từ dễ bị hiểu là tiêu cực, nên lời chúc sẽ được xem trước rồi mới đăng." });

    var status = "approved";
    if (issues.some(function (i) { return i.level === "reject"; })) status = "rejected";
    else if (issues.length) status = "pending";
    return { status: status, issues: issues, flagged: bad.hard.concat(bad.soft) };
  }

  return { check: check };
})();

if (typeof module !== "undefined") module.exports = Moderation;
