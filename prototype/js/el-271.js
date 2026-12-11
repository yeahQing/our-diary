/* Lucian UX/UI Prompt #271 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#271 */
window.Lucian = window.Lucian || {};
// 回忆时间轴。原元素是产品更新日志：竖向时间线 + 顶部筛选标签，标签的高亮胶囊滑过去，
// 不匹配的条目折起、其余合拢。这里把每个条目换成「一天的日卡」，并加了月份分隔和搜索。
Lucian.timeline = {
  html: function (o) {
    return '<div class="ux u271">' +
      '<div class="u271-hd"><h3></h3><p></p><div class="u271-cs" role="radiogroup" aria-label="筛选"><span class="u271-pl" aria-hidden="true"></span></div>' + (o.tools || '') + '</div>' +
      '<div class="u271-sc" tabindex="0" aria-label="回忆时间轴"><div class="u271-tl"></div></div>' +
      '</div>';
  },
  mount: function (root, o) {
    var cs = root.querySelector('.u271-cs'), pl = root.querySelector('.u271-pl'), tl = root.querySelector('.u271-tl'), sc = root.querySelector('.u271-sc'), hd = root.querySelector('.u271-hd');
    root.querySelector('h3').textContent = o.title;
    root.querySelector('p').textContent = o.sub;
    var CH = o.chips, rows = o.rows, q = '';
    var days = rows.filter(function (r) { return r.day; });
    function show(r, i) { var t = CH[i].test; return !(t && !t(r.day)) && !(q && !o.match(r.day, q)); }
    var B = CH.map(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'u271-ch'; b.setAttribute('role', 'radio');
      var n = i ? days.filter(function (r) { return c.test(r.day); }).length : days.length;
      b.innerHTML = '<span></span><i>' + n + '</i>'; b.firstChild.textContent = c.label;
      b.addEventListener('click', function () { pick(i); });
      b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); var k = (i + d + CH.length) % CH.length; pick(k); B[k].focus(); } });
      cs.appendChild(b); return b;
    });
    var R = [], months = [];
    rows.forEach(function (r) {
      if (r.month) {
        var h = document.createElement('div'); h.className = 'app-month';
        h.innerHTML = '<div><span></span><em>' + r.count + ' 天</em></div>'; h.querySelector('span').textContent = r.month;
        tl.appendChild(h); months.push({ h: h, list: [] }); return;
      }
      var w = document.createElement('div'); w.className = 'u271-en app-day'; w.innerHTML = '<div>' + r.html + '</div>';
      w.setAttribute('role', 'button'); w.tabIndex = 0;
      w.addEventListener('click', function () { if (o.onOpen) o.onOpen(r.day); });
      w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (o.onOpen) o.onOpen(r.day); } });
      tl.appendChild(w);
      var it = { w: w, day: r.day }; R.push(it);
      if (months.length) months[months.length - 1].list.push(it);
    });
    var cur = -1;
    function pill() { pl.style.transform = 'translateX(calc(' + cur * 100 + '% + ' + cur * 2 + 'px))'; }
    function apply() {
      R.forEach(function (r) { var off = !show(r, cur); r.w.classList.toggle('is-off', off); r.w.setAttribute('aria-hidden', String(off)); r.w.tabIndex = off ? -1 : 0; });
      months.forEach(function (m) { m.h.classList.toggle('is-off', !m.list.some(function (r) { return !r.w.classList.contains('is-off'); })); });
    }
    function pick(i) {
      if (i === cur) return;
      cur = i;
      B.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
      pill(); apply();
      if (o.onFilter) o.onFilter();
    }
    function pad() { sc.style.paddingTop = (hd.offsetHeight + 14) + 'px'; }
    pick(0);
    pad();
    window.addEventListener('resize', pad);
    return {
      search: function (v) { q = String(v || '').trim(); apply(); },
      // 回到「全部」并清空搜索
      reset: function () { q = ''; pick(0); },
      count: function () { return R.filter(function (r) { return !r.w.classList.contains('is-off'); }).length; },
      // 滚到某一天（需要它在当前筛选下可见），并短暂高亮
      jump: function (pred) {
        var r = R.filter(function (x) { return !x.w.classList.contains('is-off') && pred(x.day); })[0];
        if (!r) return false;
        sc.scrollTop = tl.offsetTop + r.w.offsetTop - hd.offsetHeight - 14;
        r.w.classList.add('is-hit');
        setTimeout(function () { r.w.classList.remove('is-hit'); }, 1600);
        return true;
      },
      repad: pad,
      destroy: function () { window.removeEventListener('resize', pad); }
    };
  }
};
