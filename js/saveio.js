/* v70.33 存檔完整匯出/匯入：全量備份（3 Slot + 目前 ro* 全鍵）檔案下載 + 字串；
   匯入支援完整備份 / 單 Slot / 舊存檔字串，覆寫前先備份現況到 yiyuPreImportBackup。 */
(function () {
  'use strict';
  if (window.__SAVEIO__) return;
  var RESERVED = /^ro(Slot\d|Active|LobbyReturn|LobbyCfg)$/;
  function allKeys() {
    var o = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && (k.indexOf('ro') === 0 || (k.indexOf('yiyu') === 0 && k !== 'yiyuPreImportBackup' && k !== 'yiyuCloudCode' && k !== 'yiyuCloudMeta')) && !RESERVED.test(k)) /* v70.168 yiyu鍵一併備份 */ o[k] = localStorage.getItem(k);
    }
    return o;
  }
  function slots() {
    var o = {};
    [1, 2, 3].forEach(function (n) {
      var v = null;
      try { v = JSON.parse(localStorage.getItem('roSlot' + n) || 'null'); } catch (e) {}
      if (v) o[n] = v;
    });
    return o;
  }
  function backupObj() {
    return {
      app: 'yiyu-story', kind: 'full-backup', ver: 1,
      gameVer: window.__VERSION__ || 'unknown', at: new Date().toISOString(), /* v70.159 讀版號單一來源 */
      slots: slots(), keys: allKeys()
    };
  }
  function download() {
    var str = JSON.stringify(backupObj());
    var blob = new Blob([str], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'yiyu-save-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    return str;
  }
  function parseBackup(raw) {
    var obj = JSON.parse(raw);
    if (obj && obj.kind === 'full-backup' && obj.slots && obj.keys) return obj;
    if (obj && obj.keys && typeof obj.keys === 'object')
      return { kind: 'full-backup', slots: { 1: obj }, keys: {} };
    if (obj && obj.v) return { kind: 'full-backup', slots: {}, keys: { roSave_v1: JSON.stringify(obj) } };
    if (obj && obj.roSave_v1) {
      var keys = {};
      Object.keys(obj).forEach(function (k) {
        if (k.indexOf('ro') === 0 || (k.indexOf('yiyu') === 0 && k !== 'yiyuPreImportBackup' && k !== 'yiyuCloudCode' && k !== 'yiyuCloudMeta')) keys[k] = typeof obj[k] === 'string' ? obj[k] : JSON.stringify(obj[k]);
      });
      return { kind: 'full-backup', slots: {}, keys: keys };
    }
    throw new Error('bad-format');
  }
  function applyBackup(b) {
    try { localStorage.setItem('yiyuPreImportBackup', JSON.stringify(backupObj())); } catch (e) {}
    var nSlots = 0;
    [1, 2, 3].forEach(function (n) {
      if (b.slots && b.slots[n]) {
        localStorage.setItem('roSlot' + n, JSON.stringify(b.slots[n])); nSlots++;
      }
    });
    var nKeys = 0;
    if (b.keys) Object.keys(b.keys).forEach(function (k) {
      if ((k.indexOf('ro') === 0 || (k.indexOf('yiyu') === 0 && k !== 'yiyuPreImportBackup' && k !== 'yiyuCloudCode' && k !== 'yiyuCloudMeta')) && !RESERVED.test(k)) {
        localStorage.setItem(k, typeof b.keys[k] === 'string' ? b.keys[k] : JSON.stringify(b.keys[k]));
        nKeys++;
      }
    });
    return { slots: nSlots, keys: nKeys };
  }
  function modal(title, bodyHTML) {
    var old = document.getElementById('saveioModal'); if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'saveioModal';
    d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,18,36,.55);display:flex;align-items:center;justify-content:center';
    d.innerHTML = '<div style="background:#fdf8ec;border:2px solid #8a6d3b;border-radius:10px;max-width:min(92vw,560px);width:560px;padding:16px;font:14px/1.6 sans-serif;color:#3a2f1a">' +
      '<b style="font-size:16px">' + title + '</b><div style="margin-top:8px">' + bodyHTML + '</div>' +
      '<div style="margin-top:12px;text-align:right"><button id="saveioClose" style="padding:6px 18px;cursor:pointer">關閉</button></div></div>';
    document.body.appendChild(d);
    d.querySelector('#saveioClose').onclick = function () { d.remove(); };
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    return d;
  }
  function openExport() {
    var b = backupObj();
    var n = Object.keys(b.slots).length;
    modal('匯出完整存檔',
      '<div>包含 ' + n + ' 個角色槽位與目前全部進度（' + Object.keys(b.keys).length + ' 項）。' +
      '換裝置／清快取前請先下載備份檔保存。</div>' +
      '<div style="margin-top:10px"><button id="saveioDl" style="padding:8px 20px;cursor:pointer">⬇ 下載備份檔 (.json)</button> ' +
      '<button id="saveioCopy" style="padding:8px 20px;cursor:pointer">複製備份字串</button></div>' +
      '<textarea id="saveioTa" readonly style="width:100%;height:90px;margin-top:10px;box-sizing:border-box"></textarea>');
    var ta = document.getElementById('saveioTa');
    ta.value = JSON.stringify(b);
    document.getElementById('saveioDl').onclick = function () { download(); };
    document.getElementById('saveioCopy').onclick = function () {
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).catch(function () {});
    };
  }
  function openImport() {
    modal('匯入完整存檔',
      '<div>選擇備份檔，或貼上備份字串。匯入會覆寫對應槽位與目前進度，覆寫前會自動備份現況。</div>' +
      '<div style="margin-top:10px"><input type="file" id="saveioFile" accept=".json,application/json,text/plain"></div>' +
      '<textarea id="saveioTa" placeholder="或貼上備份字串…" style="width:100%;height:90px;margin-top:10px;box-sizing:border-box"></textarea>' +
      '<div style="margin-top:10px"><button id="saveioGo" style="padding:8px 20px;cursor:pointer">匯入並重新載入</button></div>' +
      '<div id="saveioMsg" style="color:#b03a2e;margin-top:6px"></div>');
    var ta = document.getElementById('saveioTa'), msg = document.getElementById('saveioMsg');
    document.getElementById('saveioFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { ta.value = String(r.result || ''); };
      r.readAsText(f);
    });
    document.getElementById('saveioGo').onclick = function () {
      var raw = (ta.value || '').trim();
      if (!raw) { msg.textContent = '請先選擇檔案或貼上字串'; return; }
      var b;
      try { b = parseBackup(raw); } catch (e) { msg.textContent = '格式錯誤：不是有效的奕語物語存檔'; return; }
      var desc = '槽位 ' + Object.keys(b.slots || {}).length + ' 個、進度 ' + Object.keys(b.keys || {}).length + ' 項';
      // v70.38 頁面內確認（不用原生 confirm）：顯示覆寫警告 + 確定/取消按鈕
      var cf = document.getElementById('saveioConfirm');
      if (!cf) {
        cf = document.createElement('div');
        cf.id = 'saveioConfirm';
        cf.style.cssText = 'margin-top:10px;padding:10px;border:1px solid #c9a86a;border-radius:8px;background:#fff6dd';
        ta.parentNode.appendChild(cf);
      }
      cf.innerHTML = '<div>確定匯入？（' + desc + '）將覆寫現有存檔，覆寫前會自動備份現況。</div>' +
        '<div style="margin-top:8px"><button id="saveioYes" style="padding:8px 20px;cursor:pointer">確定匯入</button> ' +
        '<button id="saveioNo" style="padding:8px 20px;cursor:pointer">取消</button></div>';
      document.getElementById('saveioNo').onclick = function () { cf.remove(); };
      document.getElementById('saveioYes').onclick = function () {
        var r = applyBackup(b);
        msg.style.color = '#2e7d32';
        msg.textContent = '匯入成功（槽位 ' + r.slots + '、進度 ' + r.keys + ' 項），重新載入中…';
        setTimeout(function () { location.reload(); }, 700);
      };
    };
  }
  function inject() {
    var imp = document.getElementById('lbImport');
    if (imp && !document.getElementById('lbExport')) {
      var b = document.createElement('button');
      b.className = 'lb-btn'; b.id = 'lbExport'; b.textContent = '匯出存檔';
      b.addEventListener('click', openExport);
      imp.parentNode.insertBefore(b, imp.nextSibling);
      imp.addEventListener('click', function () {
        setTimeout(function () {
          var ta = document.getElementById('lbImpTa');
          if (ta && !document.getElementById('saveioFileLb')) {
            var f = document.createElement('input');
            f.type = 'file'; f.id = 'saveioFileLb'; f.accept = '.json,application/json,text/plain';
            f.style.margin = '8px 0';
            f.addEventListener('change', function () {
              var file = f.files && f.files[0]; if (!file) return;
              var r = new FileReader();
              r.onload = function () { ta.value = String(r.result || ''); };
              r.readAsText(file);
            });
            ta.parentNode.insertBefore(f, ta);
          }
        }, 60);
      }, true);
    }
    var menu = document.getElementById('sysMenu');
    if (menu && !menu.querySelector('[data-a="exportfull"]')) {
      var foot = menu.querySelector('.sm-foot');
      [['exportfull', '⬇ 匯出完整備份（檔案）', openExport],
       ['importfull', '⬆ 匯入完整備份（檔案）', openImport]].forEach(function (row) {
        var btn = document.createElement('button');
        btn.dataset.a = row[0]; btn.textContent = row[1];
        btn.addEventListener('click', function () { menu.classList.remove('on'); row[2](); });
        if (foot) menu.insertBefore(btn, foot); else menu.appendChild(btn);
      });
    }
  }
  var css = document.createElement('style');
  css.textContent = '#cs .cs-anim .cs-hint{position:static!important;margin-top:3px;background:transparent}';
  document.head.appendChild(css);
  document.addEventListener('click', function (e) {
    if (!e.target || e.target.id !== 'lbImpOk') return;
    var ta = document.getElementById('lbImpTa');
    var raw = ta ? (ta.value || '').trim() : '';
    if (!raw) return;
    var obj = null;
    try { obj = JSON.parse(raw); } catch (err) { return; }
    if (!(obj && obj.kind === 'full-backup')) return;
    e.stopPropagation(); e.preventDefault();
    // v70.38 頁面內兩段確認（不用原生 confirm）：第一次按改按鈕文字，4 秒內再按才匯入
    var btn = e.target;
    if (!btn.dataset.saveioArmed) {
      btn.dataset.saveioArmed = '1';
      btn.dataset.saveioLabel = btn.textContent;
      btn.textContent = '將覆寫存檔，再按一次確定匯入';
      setTimeout(function () {
        delete btn.dataset.saveioArmed;
        if (btn.dataset.saveioLabel) btn.textContent = btn.dataset.saveioLabel;
      }, 4000);
      return;
    }
    applyBackup(parseBackup(raw));
    location.reload();
  }, true);
  setInterval(inject, 800); inject();
  window.__SAVEIO__ = { backupObj: backupObj, parseBackup: parseBackup, applyBackup: applyBackup, openExport: openExport, openImport: openImport };
})();
