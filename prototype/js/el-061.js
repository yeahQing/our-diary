/* Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061 */
window.Lucian = window.Lucian || {};
// 照片大图。原元素自带一个两列缩略图网格；这里去掉网格，改成给页面里任意位置的照片缩略图接上：
// 点开后从缩略图位置放大到全屏，双击放大、左右切图、下拉关闭、键盘 Esc / 方向键，都和原来一样。
Lucian.lightbox = (function () {
  var uid = 'u061' + Math.random().toString(36).slice(2, 7);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function art(p, k) {
    var g = uid + k + Math.random().toString(36).slice(2, 5), c = p.c;
    return '<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".6" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
      '<rect width="300" height="400" fill="url(#' + g + ')"/><circle cx="' + (p.m === 1 ? 80 : 210) + '" cy="150" r="46" fill="#fff" opacity=".55"/>' +
      '<path d="M0 270 C 70 220 130 250 190 230 S 270 210 300 240 V400 H0Z" fill="' + c[2] + '" opacity=".55"/>' +
      '<path d="M0 310 C 80 280 150 320 220 300 S 290 290 300 300 V400 H0Z" fill="' + c[2] + '" opacity=".85"/></svg>';
  }
  function render(p, k) {
    if (p.url) return '<img src="' + esc(p.url) + '" alt="' + esc(p.t || '') + '">';
    return art(p, k);
  }
  return {
    art: art,
    render: render,
    html: function () {
      return '<div class="ux u061">' +
        '<div class="u061-scrim" aria-hidden="true"></div>' +
        '<div class="u061-view" role="dialog" aria-modal="true" aria-label="照片" aria-hidden="true"><div class="u061-img"></div>' +
        '<div class="u061-ui"><span class="u061-zoom">2× 放大</span><button class="u061-x" type="button" aria-label="关闭"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="u061-cap" aria-live="polite"><span><small></small><b></b></span><em></em></div></div></div></div>';
    },
    mount: function (root, o) {
      o = o || {};
      var view = root.querySelector('.u061-view'), img = root.querySelector('.u061-img');
      var scrim = root.querySelector('.u061-scrim'), xBtn = root.querySelector('.u061-x'), cap = root.querySelector('.u061-cap');
      var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var FULL = o.fullRadius || '30px', TH = '18px';
      var P = [], ths = [], cur = -1, isOpen = false, z = 1, tx = 0, ty = 0;
      function rectOf(i) {
        var t = ths[i];
        if (!t || !t.isConnected) return { l: root.clientWidth / 2 - 60, t: root.clientHeight / 2 - 60, w: 120, h: 120 };
        var r = t.getBoundingClientRect(), b = root.getBoundingClientRect();
        return { l: r.left - b.left, t: r.top - b.top, w: r.width, h: r.height };
      }
      function caption() {
        var p = P[cur];
        cap.querySelector('small').textContent = p.s || '';
        cap.querySelector('b').textContent = p.t || '';
        cap.querySelector('em').textContent = (cur + 1) + ' / ' + P.length;
      }
      function setZoom(nz, ox, oy) {
        var W = view.clientWidth, H = view.clientHeight;
        if (nz > 1) { tx = Math.min(0, Math.max(W - W * nz, ox - (ox - tx) * nz / z)); ty = Math.min(0, Math.max(H - H * nz, oy - (oy - ty) * nz / z)); }
        else { tx = 0; ty = 0; }
        z = nz;
        img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
        root.classList.toggle('is-zoom', z > 1);
      }
      function morph(from, to, done) {
        var full = { l: 0, t: 0, w: root.clientWidth, h: root.clientHeight };
        var a = from || full, b = to || full;
        if (rm) { if (done) done(); return; }
        view.animate([
          { left: a.l + 'px', top: a.t + 'px', width: a.w + 'px', height: a.h + 'px', borderRadius: from ? TH : FULL },
          { left: b.l + 'px', top: b.t + 'px', width: b.w + 'px', height: b.h + 'px', borderRadius: to ? TH : FULL }
        ], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = function () { if (done) done(); };
      }
      function open(btn, gallery) {
        if (isOpen) return;
        P = gallery(); cur = -1;
        for (var i = 0; i < P.length; i++) if (P[i].btn === btn) { cur = i; break; }
        if (cur < 0) return;
        ths = P.map(function (p) { return p.btn || null; });
        isOpen = true;
        img.innerHTML = render(P[cur], 'v');
        setZoom(1);
        caption();
        root.classList.add('is-open');
        view.setAttribute('aria-hidden', 'false');
        if (ths[cur]) ths[cur].classList.add('away');
        if (o.onToggle) o.onToggle(true);
        morph(rectOf(cur), null, function () { root.classList.add('is-ready'); xBtn.focus({ preventScroll: true }); });
      }
      function close() {
        if (!isOpen) return;
        var i = cur;
        root.classList.remove('is-ready', 'is-zoom');
        setZoom(1);
        view.style.transform = '';
        root.style.removeProperty('--so');
        scrim.style.opacity = '0';
        morph(null, rectOf(i), function () {
          isOpen = false;
          root.classList.remove('is-open');
          scrim.style.opacity = '';
          view.setAttribute('aria-hidden', 'true');
          if (ths[i] && ths[i].isConnected) { ths[i].classList.remove('away'); ths[i].focus({ preventScroll: true }); }
          if (o.onToggle) o.onToggle(false);
        });
      }
      function go(d) {
        if (!isOpen || P.length < 2) return;
        var n = (cur + d + P.length) % P.length;
        if (ths[cur]) ths[cur].classList.remove('away');
        cur = n;
        if (ths[cur]) ths[cur].classList.add('away');
        setZoom(1);
        if (!rm) img.animate([{ transform: 'translateX(' + (d * 40) + 'px)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
        img.innerHTML = render(P[n], 'v');
        caption();
      }
      xBtn.addEventListener('click', close);
      scrim.addEventListener('click', close);
      view.addEventListener('dblclick', function (e) {
        if (e.target.closest('button')) return;
        var r = view.getBoundingClientRect(), k = view.clientWidth / r.width;
        img.classList.remove('now');
        setZoom(z > 1 ? 1 : 2, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
      });
      view.addEventListener('wheel', function (e) {
        if (!isOpen) return;
        e.preventDefault();
        var r = view.getBoundingClientRect(), k = view.clientWidth / r.width;
        img.classList.add('now');
        setZoom(Math.max(1, Math.min(3, z * (e.deltaY < 0 ? 1.12 : 0.89))), (e.clientX - r.left) * k, (e.clientY - r.top) * k);
      }, { passive: false });
      var sx = 0, sy = 0, ox = 0, oy = 0, mode = '';
      view.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button') || !isOpen) return;
        sx = e.clientX; sy = e.clientY; ox = tx; oy = ty; mode = 'wait';
        view.setPointerCapture(e.pointerId);
      });
      view.addEventListener('pointermove', function (e) {
        if (!mode) return;
        var r = view.getBoundingClientRect(), k = view.clientWidth / r.width;
        var dx = (e.clientX - sx) * k, dy = (e.clientY - sy) * k;
        if (mode === 'wait' && Math.hypot(dx, dy) > 6) mode = z > 1 ? 'pan' : Math.abs(dy) > Math.abs(dx) ? 'down' : 'side';
        if (mode === 'pan') {
          img.classList.add('now');
          var W = view.clientWidth, H = view.clientHeight;
          tx = Math.min(0, Math.max(W - W * z, ox + dx)); ty = Math.min(0, Math.max(H - H * z, oy + dy));
          img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
        } else if (mode === 'down') {
          var d = Math.max(0, dy);
          view.style.transform = 'translateY(' + d + 'px) scale(' + (1 - d / 1600) + ')';
          root.style.setProperty('--so', Math.max(0.2, 1 - d / 300).toFixed(2));
        } else if (mode === 'side') {
          img.classList.add('now');
          img.style.transform = 'translateX(' + dx * 0.5 + 'px)';
        }
      });
      function up(e) {
        if (!mode) return;
        var r = view.getBoundingClientRect(), k = view.clientWidth / r.width;
        var dx = (e.clientX - sx) * k, dy = (e.clientY - sy) * k, m = mode;
        mode = '';
        img.classList.remove('now');
        if (m === 'down') {
          if (dy > 110) { close(); return; }
          view.style.transition = 'transform .4s cubic-bezier(.34,1.4,.64,1)';
          view.style.transform = '';
          root.style.removeProperty('--so');
          setTimeout(function () { view.style.transition = ''; }, 420);
        } else if (m === 'side') {
          img.style.transform = '';
          if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1);
        }
      }
      view.addEventListener('pointerup', up);
      view.addEventListener('pointercancel', up);
      // 按键监听挂在 document 上：点过图片本身后焦点会掉回页面，挂在大图容器上的话 Esc 就不管用了
      document.addEventListener('keydown', function (e) {
        if (!isOpen) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        else if (e.key === 'Tab') { e.preventDefault(); xBtn.focus(); }
      });
      // 给任意位置的一张缩略图接上大图。gallery() 每次调用时返回当前这组照片（含各自的 btn）
      function wire(btn, gallery, photo) {
        photo.btn = btn;                                       // 打开大图时按这个找到被点的是哪一张
        btn.classList.add('u061-th');
        btn.setAttribute('type', 'button');
        btn.setAttribute('aria-label', '查看照片：' + (photo.t || ''));
        btn.innerHTML = render(photo, 't' + Math.random().toString(36).slice(2, 5));
        btn.addEventListener('click', function (e) { e.stopPropagation(); open(btn, gallery); });
      }
      return { wire: wire, close: close, isOpen: function () { return isOpen; } };
    }
  };
})();
