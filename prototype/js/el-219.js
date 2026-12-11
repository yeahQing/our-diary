/* Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219 */
window.Lucian = window.Lucian || {};
// 深色模式切换：按下按钮，深色画面从按钮位置以圆形铺开，图标同时从太阳转成月亮。
// 原元素用「浅色页 + 深色页两层叠放」来做这个效果；这里的页面是实时内容，没法复制成两层，
// 所以改用浏览器的视图过渡（View Transitions）来叠这两层。圆的展开时长、曲线、图标的旋转都沿用原值，
// 写在 app.css 的 ::view-transition 规则里。不支持视图过渡的浏览器直接切换。
Lucian.themeToggle = {
  SUN: '<svg class="u219-sun" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor"/><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></g></svg>',
  MOON: '<svg class="u219-moon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3z" fill="currentColor"/></svg>',
  html: function () {
    return '<span class="u219-lt app-tg" style="--fg:var(--ux-ink);--card:var(--ux-surface-2);--ln:var(--ux-line);--ac:var(--ux-accent)">' +
      '<button type="button" class="u219-tg" aria-label="切换到深色模式" aria-pressed="false">' + this.SUN + this.MOON + '</button></span>';
  },
  mount: function (wrap, o) {
    var t = wrap.querySelector('.u219-tg');
    function sync() {
      var dark = !!o.isDark();
      wrap.classList.toggle('u219-dk', dark); wrap.classList.toggle('u219-lt', !dark);
      t.setAttribute('aria-label', dark ? '切换到浅色模式' : '切换到深色模式');
      t.setAttribute('aria-pressed', String(dark));
    }
    t.addEventListener('click', function () {
      var toDark = !o.isDark();
      var b = t.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      var doc = document.documentElement;
      // 圆心是按钮中心，半径要够到最远的那个角
      doc.style.setProperty('--vt-x', x.toFixed(0) + 'px');
      doc.style.setProperty('--vt-y', y.toFixed(0) + 'px');
      doc.style.setProperty('--vt-r', Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 'px');
      doc.setAttribute('data-vt-dir', toDark ? 'dark' : 'light');
      var go = function () { o.setDark(toDark); sync(); };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) { go(); return; }
      document.startViewTransition(go);
    });
    sync();
  }
};
