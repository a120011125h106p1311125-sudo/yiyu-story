/* FIX157 v70.157 結構批狀態讀值:不擋 UI、無導航 interval 競寫。
   移動不動時 console 執行 __STATE157__() 一眼定位:
   GPAUSE/LOBBY_ON/焦點/座標/目的地/zone/版號。 */
(function () {
'use strict';
if (window.__FIX157__) return; window.__FIX157__ = 1;
window.__FIX155_ROUTE__ = 0;
window.__FIX156_KB__ = 0;
window.__STATE157__ = function () {
  var R = window.__RO3__, p = R && R.player;
  var ae = document.activeElement;
  var km = window.__KEYMV__ || {};
  var ci = document.getElementById ? document.getElementById('chatInput129') : null;
  var s = {
    version: window.__VERSION__ || null,
    GPAUSE: !!window.__GPAUSE__,
    LOBBY_ON: !!window.__LOBBY_ON__,
    activeElement: ae ? (ae.tagName + (ae.id ? '#' + ae.id : '')) : null,
    zone: R && R.ZONE ? R.ZONE.id : null,
    pos: p && p.pos ? { x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2) } : null,
    moveTarget: p && p.moveTarget ? { x: +p.moveTarget.x.toFixed(2), z: +p.moveTarget.z.toFixed(2) } : null,
    goal: p && p.goal ? { x: +p.goal.x.toFixed(2), z: +p.goal.z.toFixed(2) } : null,
    dead: !!(p && p.dead),
    cast: !!(p && p.cast),
    socket: !!(window.__ROITEM__ && window.__ROITEM__.socketOn && window.__ROITEM__.socketOn()),
    keymv: { up: !!km.up, down: !!km.down, left: !!km.left, right: !!km.right },
    chatLen: ci ? (ci.value || '').length : null
  };
  try { console.log('[STATE157]', JSON.stringify(s)); } catch (e) {}
  return s;
};
window.__STATE158__ = window.__STATE157__; /* v70.158 別名,欄位同上 */
})();
