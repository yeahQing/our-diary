/* Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078 */
window.Lucian = window.Lucian || {};
Lucian.chat = (function () {
  var ARROW = '<svg viewBox="0 0 14 14"><path d="M5.5 3.5L2 7l3.5 3.5M2 7h6.5a3.5 3.5 0 0 1 3.5 3.5"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 记录流里的一行。原元素是右滑对方的消息来回复，这里改成左滑自己的分享来编辑。
  function row(o) {
    var m = document.createElement('div');
    m.className = 'u078-m' + (o.me ? ' me' : '');
    m.innerHTML = '<span class="u078-rep" aria-hidden="true">' + ARROW + '</span>' + o.html +
      '<span class="app-time">' + esc(o.hm) + '</span>' +
      (o.me ? '<button class="u078-rb" type="button" aria-label="编辑这条分享">' + ARROW + '</button>' : '');
    m._entry = o.entry;
    m.setAttribute('data-t', o.text || '');
    if (o.animate) m.classList.add('in');
    m.addEventListener('animationend', function (e) { if (e.target === m) m.classList.remove('in'); });
    if (o.me) wire(m, o.onEdit);
    return m;
  }

  function wire(m, onEdit) {
    var me = m.classList.contains('me');
    var bub = m.querySelector('.u078-bub'), rep = m.querySelector('.u078-rep'), sx = 0, dx = 0, down = false;
    bub.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      down = true; sx = e.clientX; dx = 0;
      try { bub.setPointerCapture(e.pointerId); } catch (er) { }
      m.classList.add('drag');
    });
    bub.addEventListener('pointermove', function (e) {
      if (!down) return;
      var raw = e.clientX - sx;
      if (me) raw = -raw;                                  // 自己的内容靠右，所以向左滑
      dx = Math.max(0, raw); var d = dx > 60 ? 60 + (dx - 60) * 0.3 : dx;
      bub.style.setProperty('--dx', (me ? -d : d) + 'px'); m.style.setProperty('--ro', Math.min(1, dx / 60).toFixed(2));
      rep.classList.toggle('full', dx >= 60);
    });
    var end = function () {
      if (!down) return; down = false; m.classList.remove('drag');
      bub.style.setProperty('--dx', '0px'); m.style.setProperty('--ro', 0); rep.classList.remove('full');
      if (dx >= 60 && onEdit) onEdit(m);
    };
    bub.addEventListener('pointerup', end); bub.addEventListener('pointercancel', end);
    var rb = m.querySelector('.u078-rb');
    if (rb) rb.addEventListener('click', function () { if (onEdit) onEdit(m); });
  }

  var composer = {
    html: function () {
      return '<div class="u078-reply"><div><div class="u078-rbox"><span><b></b><em></em></span><button class="u078-rx" type="button" aria-label="取消编辑" tabindex="-1"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3L3 9"/></svg></button></div></div></div>' +
        '<div class="cmp-tray" aria-label="待发送的照片" hidden></div>' +
        '<form class="u078-bar u333-bar" autocomplete="off">' +
        '<span class="u333-rec" aria-hidden="true"><i class="u333-dot"></i><span class="u333-tm">0:00</span><div class="u333-wv"></div></span>' +
        '<span class="u333-cx" aria-hidden="true">‹ 左滑取消</span>' +
        '<span class="u333-trash" aria-hidden="true"><svg viewBox="0 0 28 30"><path class="bd" d="M6 11h16l-1.3 14.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8z"/><path d="M11.5 15v8M16.5 15v8"/><g class="lid"><path d="M3.5 8h21M10.5 8V5.8a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8"/></g></svg></span>' +
        '<span class="u333-bl" aria-hidden="true"></span>' +
        '<button class="cmp-add" type="button" aria-label="添加照片"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
        '<input class="cmp-file" type="file" accept="image/*" multiple hidden>' +
        '<input class="u078-in" type="text" placeholder="说点什么…" aria-label="写一条分享" autocomplete="off">' +
        '<button class="u078-send u333-mic" type="submit" aria-label="按住说话"><svg class="mic" viewBox="0 0 20 20" aria-hidden="true"><rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M5 10a5 5 0 0 0 10 0M10 15v2.5"/></svg><svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10L16.5 3.5 12 16.5 9.5 11z"/></svg></button>' +
        '</form>';
    },
    mount: function (root, hooks) {
      hooks = hooks || {};
      var reply = root.querySelector('.u078-reply'), rb = reply.querySelector('b'), rt = reply.querySelector('em'), rx = root.querySelector('.u078-rx');
      var form = root.querySelector('.u078-bar'), input = root.querySelector('.u078-in'), send = root.querySelector('.u078-send');
      var add = root.querySelector('.cmp-add'), file = root.querySelector('.cmp-file'), tray = root.querySelector('.cmp-tray');
      var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var target = null, picks = [], swallow = 0, dead = false;

      function sync() {
        var on = !!(input.value.trim() || picks.length);
        send.classList.toggle('go', on);
        send.setAttribute('aria-label', on ? '发送' : '按住说话');
      }
      function renderTray() {
        tray.hidden = !picks.length;
        tray.innerHTML = picks.map(function (p, k) {
          return '<span class="cmp-pick"><img src="' + p.url + '" alt=""><button type="button" data-k="' + k + '" aria-label="移除这张照片"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9"/></svg></button></span>';
        }).join('');
      }
      function setEdit(m) {
        target = m;
        rb.textContent = '正在编辑 · ' + (m._entry.hm || '');
        rt.textContent = m._entry.text || '';
        reply.classList.add('on'); rx.tabIndex = 0;
        input.value = m._entry.text || '';
        sync();
        input.focus({ preventScroll: true });
      }
      function clearEdit() { target = null; reply.classList.remove('on'); rx.tabIndex = -1; }

      add.addEventListener('click', function () { file.click(); });
      file.addEventListener('change', function () {
        Array.prototype.forEach.call(file.files, function (f) { picks.push({ url: URL.createObjectURL(f), name: f.name }); });
        file.value = ''; renderTray(); sync(); input.focus({ preventScroll: true });
      });
      tray.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-k]');
        if (!b) return;
        picks.splice(+b.getAttribute('data-k'), 1); renderTray(); sync(); input.focus({ preventScroll: true });
      });
      input.addEventListener('input', sync);
      rx.addEventListener('click', function () { clearEdit(); input.value = ''; sync(); input.focus(); });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && target) { e.preventDefault(); clearEdit(); input.value = ''; sync(); }
        else if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (dead) return;
        if (swallow) { swallow = 0; return; }                // 按住录音松开后浏览器会补一次 click，这里拦掉
        var v = input.value.trim();
        if (!v && !picks.length) {
          if (!rm) send.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300 });
          return;
        }
        var payload = { text: v, photos: picks.slice(), edit: target ? target._entry : null };
        input.value = ''; picks = []; renderTray(); sync();
        clearEdit();
        if (hooks.onSend) hooks.onSend(payload);
      });
      sync();
      return {
        row: row, setEdit: setEdit, clearEdit: clearEdit, sync: sync, input: input,
        // 用键盘录音时松开后不会再触发 click，所以这个标记过一会儿自动清掉，免得吞掉下一次真正的发送
        swallowOnce: function () { swallow = 1; setTimeout(function () { swallow = 0; }, 400); },
        destroy: function () { dead = true; }
      };
    }
  };
  return { row: row, composer: composer, esc: esc };
})();
