/* Tiện ích dùng chung: lưu trữ an toàn + hộp xác nhận tự làm (thay confirm()) */
var Store = (function () {
  var mem = {};
  function wrap(kind) {
    function s() { try { var x = window[kind]; x.setItem("__t", "1"); x.removeItem("__t"); return x; } catch (e) { return null; } }
    return {
      get: function (k) { var x = s(); try { return x ? x.getItem(k) : (mem[kind + k] || null); } catch (e) { return mem[kind + k] || null; } },
      set: function (k, v) { var x = s(); try { if (x) x.setItem(k, v); else mem[kind + k] = v; } catch (e) { mem[kind + k] = v; } },
      del: function (k) { var x = s(); try { if (x) x.removeItem(k); } catch (e) {} delete mem[kind + k]; }
    };
  }
  return { local: wrap("localStorage"), session: wrap("sessionStorage") };
})();

function askConfirm(msg, okLabel) {
  return new Promise(function (resolve) {
    var box = document.createElement("div");
    box.className = "modal-bg";
    box.innerHTML = '<div class="win modal" role="alertdialog" aria-modal="true" style="max-width:420px"><div class="win-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="win-tab">xac-nhan</span></div>' +
      '<div class="body"><p style="margin:0 0 16px"></p><div class="actions" style="justify-content:flex-end"><button class="btn btn-ghost btn-sm" data-no>Huỷ</button><button class="btn btn-red btn-sm" data-yes></button></div></div></div>';
    box.querySelector("p").textContent = msg;
    box.querySelector("[data-yes]").textContent = okLabel || "Xoá";
    function done(v) { box.remove(); document.removeEventListener("keydown", key); resolve(v); }
    function key(e) { if (e.key === "Escape") done(false); }
    box.querySelector("[data-no]").onclick = function () { done(false); };
    box.querySelector("[data-yes]").onclick = function () { done(true); };
    box.onclick = function (e) { if (e.target === box) done(false); };
    document.addEventListener("keydown", key);
    document.body.appendChild(box);
    box.querySelector("[data-yes]").focus();
  });
}
