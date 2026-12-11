/* Lucian UX/UI Prompt #355 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#355 */
window.Lucian = window.Lucian || {};
// 云端保存状态：一有改动，云朵里三个点上下跳动表示「保存中」；停下来变成一个对勾「已保存」，
// 并随时间变成「x 秒前保存」。断网时云朵上划一道斜线，恢复后一个箭头转着同步回去。
// 原元素自带一个编辑器和「离线」开关；这里只保留状态胶囊，离线改由真实的网络事件触发。
Lucian.autosave = {
  html: function () {
    return '<span class="ux u355 app-save" data-s="saved"><span class="u355-st" role="status"><svg viewBox="0 0 24 20" aria-hidden="true"><path class="u355-cl" d="M7 16.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 7.6 4.5 4.5 0 0 0 7 16.5z"/><circle class="u355-d" cx="9" cy="12" r="1.2"/><circle class="u355-d" cx="12.5" cy="12" r="1.2"/><circle class="u355-d" cx="16" cy="12" r="1.2"/><path class="u355-ok" d="M9.3 12l2.2 2.1 4-4.2"/><path class="u355-sl" d="M4 2l17 17"/><path class="u355-sy" d="M15.5 10.5a3.4 3.4 0 1 1-1-2.4M15.5 6.8v1.8h-1.8"/></svg><span class="u355-tx"></span></span></span>';
  },
  mount: function (root, o) {
    o = o || {};
    var tx = root.querySelector('.u355-tx');
    var offline = false, savedAt = Date.now(), t1 = 0, t2 = 0;
    function state(s, text) { root.setAttribute('data-s', s); tx.textContent = text; }
    function ago() {
      var s = Math.floor((Date.now() - savedAt) / 1000);
      if (s < 10) return '刚刚已保存';
      if (s < 60) return s + ' 秒前保存';
      return Math.floor(s / 60) + ' 分钟前保存';
    }
    function edited() {
      clearTimeout(t1); clearTimeout(t2);
      if (offline) { state('local', '已存在本机'); return; }
      state('saving', '保存中');
      t1 = setTimeout(function () {
        t2 = setTimeout(function () { if (!root.isConnected) return; savedAt = Date.now(); state('saved', ago()); }, 900);
      }, 500);
    }
    function setOffline(v) {
      offline = v;
      clearTimeout(t1); clearTimeout(t2);
      if (offline) { state('local', '网络断了，先存在本机'); return; }
      state('sync', '同步中');
      t2 = setTimeout(function () { if (!root.isConnected) return; savedAt = Date.now(); state('saved', ago()); }, 1300);
    }
    function off() { setOffline(true); }
    function onn() { setOffline(false); }
    window.addEventListener('offline', off);
    window.addEventListener('online', onn);
    state('saved', o.idle || '都已保存到云端');
    var iv = setInterval(function () {
      if (!root.isConnected) { clearInterval(iv); return; }
      if (root.getAttribute('data-s') === 'saved') tx.textContent = ago();
    }, 1000);
    return {
      edited: edited,
      destroy: function () { clearInterval(iv); clearTimeout(t1); clearTimeout(t2); window.removeEventListener('offline', off); window.removeEventListener('online', onn); }
    };
  }
};
