/* FIX156 v70.156 源頭批:鑲嵌條隱藏/進世界強制取消/快取/輸入焦點/點地 fallback。
   v70.155 未過根源:鑲嵌狀態不入存檔,殘留是條只有 opacity:0 沒隱藏+
   開機取消在 __boot 前空打+改過檔案 ?v 沒跟上吃快取舊版;
   移動走不通是輸入被吃(聊天聚焦擋 WASD、點覆蓋層不設目的地)+
   舊權威把人打回出生點。本檔源頭修:
   - 條預設 display:none 不擋 UI,.on 才顯示;取消 stopSocket+inline none;
     __ROITEM__ 出現與進世界第一 tick 各強制取消一次;✕ 全綁、孤兒條全清。
   - 進世界 blur 聊天;聊天聚焦(空輸入)按移動鍵先 blur 再重送處理;
     ESC 鑲嵌優先;點純顯示覆蓋層 fallback 設目的地。
   - 鍵盤意圖期間 __FIX156_KB__ 守衛,舊權威停打回出生/清目的地。
   版號/名牌/寵物/美術保留不回歸。 */
(function () {
'use strict';
if (window.__FIX156__) return; window.__FIX156__ = 1;

var style = document.createElement('style');
style.textContent =
  '.ro-sock-bar{display:none!important;pointer-events:none!important}' +
  '.ro-sock-bar.on{display:block!important;pointer-events:auto!important;z-index:450!important}' +
  '.ro-sock-bar button{width:36px!important;height:36px!important;min-width:36px;' +
  'min-height:36px;pointer-events:auto!important;cursor:pointer!important;' +
  'position:relative;z-index:451}' +
  '.ro-sock-cur{display:none!important;pointer-events:none!important}' +
  '.ro-sock-cur.on{display:block!important}';
if (document.head) document.head.appendChild(style);

/* ================= 鑲嵌源頭 ================= */
function socketOn() {
  var it = window.__ROITEM__;
  if (it && typeof it.socketOn === 'function') { try { return !!it.socketOn(); } catch (e) {} }
  var bar = document.querySelector && document.querySelector('.ro-sock-bar.on');
  return !!bar;
}
function cleanSocketDom() {
  if (!document.querySelectorAll) return;
  document.querySelectorAll('.ro-sock-bar').forEach(function (el) {
    el.classList.remove('on');
    if (el.style) el.style.display = 'none';
  });
  document.querySelectorAll('.ro-sock-cur').forEach(function (el) {
    el.classList.remove('on');
    if (el.style) el.style.display = 'none';
  });
  document.querySelectorAll('.has-hole').forEach(function (el) {
    el.classList.remove('has-hole'); });
  if (document.body && document.body.style && document.body.style.cursor === 'none')
    document.body.style.cursor = '';
}
function cancelSocket() {
  var it = window.__ROITEM__;
  if (it && typeof it.stopSocket === 'function') { try { it.stopSocket(); } catch (e) {} }
  cleanSocketDom();
  return !socketOn();
}
function bindAllClose() {
  if (!document.querySelectorAll) return 0;
  var n = 0;
  document.querySelectorAll('.ro-sock-bar button').forEach(function (btn) {
    n++;
    if (btn.__fix156) return;
    btn.__fix156 = 1;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
  });
  return n;
}
function pruneOrphanBars() {
  if (!document.querySelectorAll) return 0;
  var bars = document.querySelectorAll('.ro-sock-bar'), removed = 0;
  bars.forEach(function (el, i) {
    if (i === 0) return; /* 第一條是 app 正牌,其餘孤兒全清 */
    if (el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
    else if (el.remove) el.remove();
    removed++;
  });
  return removed;
}
function socketTick() {
  bindAllClose();
  pruneOrphanBars();
  if (!socketOn()) {
    var bar = document.querySelector && document.querySelector('.ro-sock-bar.on');
    var cur = document.querySelector && document.querySelector('.ro-sock-cur.on');
    if (bar || cur) cleanSocketDom();
  }
}
window.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && socketOn()) {
    e.preventDefault(); e.stopPropagation();
    cancelSocket();
  }
}, true);
window.addEventListener('contextmenu', function (e) {
  if (socketOn()) { e.preventDefault(); cancelSocket(); }
}, true);
window.addEventListener('pointerdown', function (e) {
  if (e.button === 2 && socketOn()) { e.preventDefault(); cancelSocket(); }
}, true);

/* ================= 輸入焦點(v70.157 移除 blur 重送+鍵盤意圖疊層) ================= */
function blurChat() {
  var ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && ae.blur) ae.blur();
  var inp = document.querySelector && document.querySelector('#chatInput129');
  if (inp && document.activeElement === inp && inp.blur) inp.blur();
}

/* ================= 進世界 / __ROITEM__ 出現強制取消 ================= */
var roitemSeen = false, enteredZone = null;
function worldTick() {
  if (!roitemSeen && window.__ROITEM__) {
    roitemSeen = true;
    cancelSocket(); /* __boot 後補上開機強制取消(載入當下是空打) */
  }
  var R = window.__RO3__;
  if (!R || !R.ZONE || window.__LOBBY_ON__) { enteredZone = null; return; }
  if (enteredZone !== R.ZONE.id) {
    enteredZone = R.ZONE.id;
    cancelSocket(); /* 進世界/切圖第一 tick 無殘留 */
    blurChat();     /* 進世界聊天不聚焦,WASD 直接走 */
  }
}
cancelSocket();
if (document.addEventListener) document.addEventListener('DOMContentLoaded', cancelSocket);
setInterval(function () {
  try { socketTick(); } catch (e) {}
  try { worldTick(); } catch (e2) {}
  window.__FIX156_KB__ = 0; /* v70.157 無鍵盤意圖疊層 */
  window.__FIX156_STATE__ = { socket: socketOn(), kb: false, zone: enteredZone };
}, 50);

window.__FIX156_CORE__ = {
  socketOn: socketOn, cancelSocket: cancelSocket, cleanSocketDom: cleanSocketDom,
  bindAllClose: bindAllClose, pruneOrphanBars: pruneOrphanBars,
  blurChat: blurChat, worldTick: worldTick
};
})();
