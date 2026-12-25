/* v70.37 雲端存檔（自訂衝突介面+429退避）
   v70.34 雲端存檔：存檔碼（密碼）綁 Cloudflare Workers KV。
   第一次設定存檔碼，之後同裝置記住自動同步；換裝置輸入同一碼下載同一存檔。
   衝突（兩邊都改過）跳提示讓玩家選覆寫或下載，不默默丟檔。 */
(function () {
  'use strict';
  if (window.__CLOUDSAVE__) return;
  var API = 'https://game-cloud-saves.yiyu-games.workers.dev/api/save', GAME = 'yiyu';
  var CODE_KEY = 'yiyuCloudCode', META_KEY = 'yiyuCloudMeta';
  function code() { try { return localStorage.getItem(CODE_KEY) || ''; } catch (e) { return ''; } }
  function meta() { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch (e) { return {}; } }
  function setMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }
  function backupStr() {
    if (!window.__SAVEIO__) return null;
    var b = window.__SAVEIO__.backupObj(); delete b.at;
    return JSON.stringify(b);
  }
  var busy = false, backoffUntil = 0;
  function simpleHash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return String(h) + ':' + s.length; }

  function upload(force) {
    var c = code(), data = backupStr();
    if (!c || !data || busy) return Promise.resolve({ skipped: true });
    if (!force && Date.now() < backoffUntil) return Promise.resolve({ rateLimited: true });
    busy = true;
    var now = Date.now(), m = meta();
    return fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: GAME, code: c, data: data, updatedAt: now, baseUpdatedAt: m.updatedAt || 0, force: !!force })
    }).then(function (r) {
      busy = false;
      if (r.status === 429) { backoffUntil = Date.now() + 300000; return { rateLimited: true }; }
      if (r.status === 409) return r.json().then(function (j) { return { conflict: true, serverUpdatedAt: j.serverUpdatedAt }; });
      if (!r.ok) throw new Error('http ' + r.status);
      setMeta({ updatedAt: now, hash: simpleHash(data) });
      return { ok: true, updatedAt: now };
    }).catch(function (e) { busy = false; throw e; });
  }
  function download() {
    var c = code();
    if (!c) return Promise.resolve({ skipped: true });
    return fetch(API + '?game=' + GAME + '&code=' + encodeURIComponent(c))
      .then(function (r) {
        if (r.status === 404) return { notFound: true };
        if (r.status === 429) { backoffUntil = Date.now() + 300000; return { rateLimited: true }; }
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || j.notFound || j.rateLimited) return j;
        var b = window.__SAVEIO__.parseBackup(j.data);
        window.__SAVEIO__.applyBackup(b);
        setMeta({ updatedAt: j.updatedAt, hash: simpleHash(backupStr() || '') });
        return { ok: true, updatedAt: j.updatedAt };
      });
  }
  function checkRemote() {
    var c = code(); if (!c) return Promise.resolve(null);
    return fetch(API + '?game=' + GAME + '&code=' + encodeURIComponent(c))
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }


  // 自訂衝突/確認介面（不用瀏覽器 confirm）：回傳 Promise<選項值|null>
  function choice(title, body, options) {
    return new Promise(function (resolve) {
      var old = document.getElementById('cloudChoice'); if (old) old.remove();
      var d = document.createElement('div');
      d.id = 'cloudChoice';
      d.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(10,18,36,.6);display:flex;align-items:center;justify-content:center';
      var btns = options.map(function (o, i) {
        return '<button data-i="' + i + '" style="padding:9px 14px;cursor:pointer;border-radius:8px;border:1px solid #8a6d3b;' +
          (o.primary ? 'background:#8a6d3b;color:#fff;font-weight:700' : 'background:#fff8e6') + '">' + o.label + '</button>';
      }).join(' ');
      d.innerHTML = '<div style="background:#fdf8ec;border:2px solid #8a6d3b;border-radius:10px;max-width:min(92vw,480px);width:480px;padding:16px;font:14px/1.6 sans-serif;color:#3a2f1a">' +
        '<b style="font-size:16px">' + title + '</b>' +
        '<div style="margin-top:8px">' + body + '</div>' +
        '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' + btns + '</div></div>';
      document.body.appendChild(d);
      function done(v) { d.remove(); resolve(v); }
      d.addEventListener('click', function (e) {
        if (e.target === d) return done(null);
        var b = e.target.closest ? e.target.closest('button[data-i]') : null;
        if (b) done(options[+b.dataset.i].value);
      });
    });
  }
  function fmtT(t) { return t ? new Date(t).toLocaleString() : '未知'; }
  function conflictDialog(serverUpdatedAt) {
    return choice('⚠ 雲端存檔衝突',
      '雲端有一份較新的存檔（' + fmtT(serverUpdatedAt) + '），這台的進度（' + fmtT(meta().updatedAt) + '）與雲端不同。<br>要保留哪一份？',
      [{ label: '⬇ 下載雲端（覆寫這台）', value: 'down', primary: true },
       { label: '⬆ 用這台覆寫雲端', value: 'up' },
       { label: '取消', value: null }]);
  }

  function modal(msg) {
    var old = document.getElementById('cloudModal'); if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'cloudModal';
    d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,18,36,.55);display:flex;align-items:center;justify-content:center';
    d.innerHTML = '<div style="background:#fdf8ec;border:2px solid #8a6d3b;border-radius:10px;max-width:min(92vw,480px);width:480px;padding:16px;font:14px/1.6 sans-serif;color:#3a2f1a">' +
      '<b style="font-size:16px">☁ 雲端存檔</b>' +
      '<div style="margin-top:8px">存檔碼就是你的密碼：第一次自己設定（至少 6 字），之後這台裝置會記住自動同步；換手機／電腦輸入同一碼，就是同一份存檔。</div>' +
      '<input id="cloudCode" type="password" placeholder="輸入存檔碼（至少 6 字）" style="width:100%;margin-top:10px;padding:8px;box-sizing:border-box" autocomplete="off">' +
      '<div style="margin-top:10px"><button id="cloudUp" style="padding:8px 16px;cursor:pointer">⬆ 上傳到雲端</button> ' +
      '<button id="cloudDown" style="padding:8px 16px;cursor:pointer">⬇ 從雲端下載</button></div>' +
      '<div id="cloudMsg" style="margin-top:8px;color:#5a4a22">' + (msg || '') + '</div>' +
      '<div style="margin-top:12px;text-align:right"><button id="cloudClose" style="padding:6px 18px;cursor:pointer">關閉</button></div></div>';
    document.body.appendChild(d);
    var inp = d.querySelector('#cloudCode'), m = d.querySelector('#cloudMsg');
    inp.value = code();
    function saveCode() {
      var v = inp.value.trim();
      if (v.length < 6) { m.textContent = '存檔碼至少 6 個字'; return false; }
      try { localStorage.setItem(CODE_KEY, v); } catch (e) {}
      return true;
    }
    d.querySelector('#cloudClose').onclick = function () { d.remove(); };
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    d.querySelector('#cloudUp').onclick = function () {
      if (!saveCode()) return;
      m.textContent = '上傳中…';
      upload(false).then(function (r) {
        if (r.rateLimited) { m.textContent = '操作太頻繁，雲端暫時限流，請約 5 分鐘後再試（本機存檔不受影響）'; return; }
        if (r.conflict) {
          return conflictDialog(r.serverUpdatedAt).then(function (v) {
            if (v === 'up') return upload(true).then(function () { m.textContent = '已覆寫上傳 ✔ 之後自動同步'; });
            if (v === 'down') return download().then(function () {
              m.textContent = '已下載雲端存檔，重新載入中…';
              setTimeout(function () { location.reload(); }, 700);
            });
            m.textContent = '已取消，兩邊存檔都保留。';
          });
        }
        m.textContent = '上傳成功 ✔ 之後這台裝置會自動同步';
      }).catch(function () { m.textContent = '上傳失敗，請檢查網路後再試（本機存檔不受影響）'; });
    };
    d.querySelector('#cloudDown').onclick = function () {
      if (!saveCode()) return;
      m.textContent = '下載中…';
      checkRemote().then(function (remote) {
        if (!remote) { m.textContent = '雲端還沒有這組存檔碼的存檔，先按「上傳到雲端」建立。'; return; }
        return choice('⬇ 從雲端下載',
          '雲端存檔時間：' + fmtT(remote.updatedAt) + '<br>下載會覆寫這台目前的進度（覆寫前會自動備份現況）。',
          [{ label: '確定下載覆寫', value: 'yes', primary: true }, { label: '取消', value: null }]
        ).then(function (v) {
          if (v !== 'yes') { m.textContent = '已取消'; return; }
          return download().then(function (r) {
            if (r && r.rateLimited) { m.textContent = '操作太頻繁，雲端暫時限流，請約 5 分鐘後再試'; return; }
            m.textContent = '下載成功，重新載入中…';
            setTimeout(function () { location.reload(); }, 700);
          });
        });
      }).catch(function () { m.textContent = '下載失敗，請檢查網路後再試'; });
    };
  }

  function inject() {
    var imp = document.getElementById('lbImport');
    if (imp && !document.getElementById('lbCloud')) {
      var b = document.createElement('button');
      b.className = 'lb-btn'; b.id = 'lbCloud'; b.textContent = '☁ 雲端存檔';
      b.addEventListener('click', function () { modal(); });
      imp.parentNode.insertBefore(b, imp.nextSibling);
    }
    var menu = document.getElementById('sysMenu');
    if (menu && !menu.querySelector('[data-a="cloudsave"]')) {
      var foot = menu.querySelector('.sm-foot');
      var btn = document.createElement('button');
      btn.dataset.a = 'cloudsave'; btn.textContent = '☁ 雲端存檔（存檔碼）';
      btn.addEventListener('click', function () { menu.classList.remove('on'); modal(); });
      if (foot) menu.insertBefore(btn, foot); else menu.appendChild(btn);
    }
  }
  setInterval(inject, 800); inject();

  // 開機檢查：雲端比本機新就提示下載（不自動覆寫）
  if (code()) {
    setTimeout(function () {
      checkRemote().then(function (remote) {
        if (!remote) return;
        var m = meta();
        if (remote.updatedAt > (m.updatedAt || 0)) {
          conflictDialog(remote.updatedAt).then(function (v) {
            if (v === 'down') download().then(function () { location.reload(); });
            else if (v === 'up') upload(true).catch(function () {});
          });
        }
      });
    }, 2500);
    // 自動同步：內容有變才上傳
    setInterval(function () {
      var data = backupStr(); if (!data) return;
      if (simpleHash(data) !== meta().hash) upload(false).catch(function () {});
    }, 60000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        var data = backupStr();
        if (data && simpleHash(data) !== meta().hash) upload(false).catch(function () {});
      }
    });
  }
  window.__CLOUDSAVE__ = { upload: upload, download: download, modal: modal, choice: choice, conflictDialog: conflictDialog };
})();
