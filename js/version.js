/* v70.313 版號單一來源:全站顯示版號與快取號只改這一處。
   index 徽章/fix754/visfix/登入列全讀 window.__VERSION__;
   sw.js 的 VER 由打包檢查與 __CACHE_VER__ 對齊(不一致不出包)。 */
window.__VERSION__ = 'v70.313';
window.__CACHE_VER__ = '1013';
(function () {
  function fill141() {
    var b = document.getElementById('verBig');
    if (b && b.textContent !== window.__VERSION__) b.textContent = window.__VERSION__;
    var v = document.getElementById('ver');
    if (v && v.textContent.indexOf(window.__VERSION__) !== 0)
      v.textContent = window.__VERSION__ + ' \u00b7 ' + v.textContent.replace(/^v70\.\d+\s*\u00b7\s*/, '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill141);
  else fill141();
})();
