/* Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041 */
window.Lucian = window.Lucian || {};
(function () {
  var ICON = {
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pair: '<circle cx="9" cy="8.5" r="3.6"/><path d="M2.8 20c.7-3.8 3.2-5.8 6.2-5.8s5.5 2 6.2 5.8"/><circle cx="17" cy="9.6" r="2.8"/><path d="M16.6 14.6c2.5.4 4.2 2.1 4.7 5.4"/>'
  };

  Lucian.tabbar = {
    html: function (items) {
      return '<div class="ux u041">' +
        '<span class="u041-shadow" aria-hidden="true"></span>' +
        '<div class="u041-bar" aria-hidden="true"></div>' +
        '<span class="u041-bub" aria-hidden="true"></span>' +
        '<ul class="u041-tabs" role="tablist" aria-label="底部导航">' +
        items.map(function (it, i) {
          return '<li role="none"><button class="u041-tab" type="button" role="tab" aria-selected="' + (i === 0) + '">' +
            '<span class="u041-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICON[it.icon] + '</svg></span>' +
            '<span class="u041-lab">' + it.label + '</span></button></li>';
        }).join('') +
        '</ul></div>';
    },
    mount: function (root, onChange) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('.u041-tab'));
      var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var x = 0, v = 0, target = 0, raf = 0, cur = 0;
      function center(t) { return t.parentNode.offsetLeft + t.offsetWidth / 2; }
      function step() {
        var a = (target - x) * 0.16 - v * 0.42;
        v += a; x += v;
        root.style.setProperty('--x', x.toFixed(2) + 'px');
        if (Math.abs(target - x) > 0.3 || Math.abs(v) > 0.3) raf = requestAnimationFrame(step);
        else { x = target; v = 0; root.style.setProperty('--x', x + 'px'); raf = 0; }
      }
      function snap() { target = center(tabs[cur]); x = target; v = 0; root.style.setProperty('--x', x + 'px'); }
      function select(i, focus) {
        cur = i;
        tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
        if (focus) tabs[i].focus();
        target = center(tabs[i]);
        if (onChange) onChange(i);
        if (rm) { x = target; root.style.setProperty('--x', x + 'px'); return; }
        if (!raf) raf = requestAnimationFrame(step);
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(i); });
        t.addEventListener('keydown', function (e) {
          var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
        });
      });
      window.addEventListener('resize', snap);
      x = target = center(tabs[0]);
      root.style.setProperty('--x', x + 'px');
      select(0);
      return {
        select: select,
        destroy: function () { cancelAnimationFrame(raf); window.removeEventListener('resize', snap); }
      };
    }
  };
})();
