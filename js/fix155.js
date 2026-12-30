/* FIX155 鑲嵌取消(ESC/右鍵/✕/開機,stopSocket 清狀態)。
   v70.157 移除 A* route+鍵盤側移疊層:移動回 app 原 mover(繞路在 updatePlayer 內)。 */
(function () {
'use strict';
if (window.__FIX155__) return; window.__FIX155__ = 1;

var style = document.createElement('style');
style.textContent =
  /* 鑲嵌條抬到背包(z400)之上,✕ 放大到可點 */
  '.ro-sock-bar{z-index:450!important;pointer-events:auto!important}' +
  '.ro-sock-bar.on{pointer-events:auto!important}' +
  '.ro-sock-bar button{width:36px!important;height:36px!important;min-width:36px;' +
  'min-height:36px;pointer-events:auto!important;cursor:pointer!important;' +
  'position:relative;z-index:451}' +
  '.ro-sock-cur{z-index:451!important;pointer-events:none!important}';
if (document.head) document.head.appendChild(style);

/* ================= 鑲嵌單一權威 ================= */
function socketOn() {
  var it = window.__ROITEM__;
  if (it && typeof it.socketOn === 'function') { try { return !!it.socketOn(); } catch (e) {} }
  var bar = document.querySelector && document.querySelector('.ro-sock-bar');
  return !!(bar && bar.classList && bar.classList.contains('on'));
}
function cleanSocketDom() {
  if (!document.querySelectorAll) return;
  document.querySelectorAll('.ro-sock-bar.on,.ro-sock-cur.on').forEach(function (el) {
    el.classList.remove('on'); });
  document.querySelectorAll('.has-hole').forEach(function (el) {
    el.classList.remove('has-hole'); });
  if (document.body && document.body.style && document.body.style.cursor === 'none')
    document.body.style.cursor = '';
}
function cancelSocket() {
  var it = window.__ROITEM__;
  if (it && typeof it.stopSocket === 'function') { try { it.stopSocket(); } catch (e) {} }
  cleanSocketDom(); /* 狀態已由 stopSocket 清,DOM 清理只兜殘留外觀 */
  return !socketOn();
}
/* ESC 優先:window capture;fix129 聊天防護見 SOCK 開不 blur 不截斷 */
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
function bindSocketClose() {
  var btn = document.querySelector && document.querySelector('.ro-sock-bar button');
  if (btn && !btn.__fix155) {
    btn.__fix155 = 1;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
  }
}
function socketTick() {
  bindSocketClose();
  /* 殘留外觀:狀態已關但條/游標還開著才清;正常鑲嵌中不清 */
  if (!socketOn()) {
    var bar = document.querySelector && document.querySelector('.ro-sock-bar.on');
    var cur = document.querySelector && document.querySelector('.ro-sock-cur.on');
    if (bar || cur) cleanSocketDom();
  }
}
/* 開機強制取消:重載不殘留(SOCK 不入存檔,此為兜底) */
cancelSocket();
if (document.addEventListener) document.addEventListener('DOMContentLoaded', cancelSocket);

setInterval(function () {
  try { socketTick(); } catch (e) {}
  var R = window.__RO3__;
  window.__FIX155_ROUTE__ = 0; /* v70.157 無 route 疊層,守衛恆關 */
  window.__FIX155_STATE__ = { zone: R && R.ZONE ? R.ZONE.id : null, route: 0, socket: socketOn() };
}, 50);

window.__FIX155_CORE__ = { socketOn: socketOn, cancelSocket: cancelSocket };
})();
