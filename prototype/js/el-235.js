/* Lucian UX/UI Prompt #235 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#235 */
window.Lucian = window.Lucian || {};
// AI 关键记录。原元素是对一篇会议记录按「Summarize」：光线扫过正文、逐句高亮，
// 然后正文折起、摘要卡片展开并逐字打出要点。这里接上「某一天的分享」和「关键记录」。
Lucian.summary = {
  html: function () {
    var S = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l1.2 3.3L10.5 5.5 7.2 6.7 6 10 4.8 6.7 1.5 5.5l3.3-1.2z" fill="currentColor"/></svg>';
    return '<div class="ux u235">' +
      '<div class="u235-hd"><div><b></b><small><span class="u235-mt"></span><span class="u235-rt"></span></small></div>' +
      '<button type="button" class="u235-go">' + S + '生成关键记录</button><button type="button" class="u235-tg"></button></div>' +
      '<div class="u235-bx"><div class="app-fold"><div><div class="u235-tx"><div class="u235-sw" aria-hidden="true"></div></div></div></div>' +
      '<div class="u235-sm" aria-live="polite"><small>' + S + '<span class="u235-sl"></span></small><ol></ol></div></div>' +
      '</div>';
  },
  mount: function (root, o) {
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    var go = root.querySelector('.u235-go'), tg = root.querySelector('.u235-tg'), tx = root.querySelector('.u235-tx'), sw = root.querySelector('.u235-sw'), ol = root.querySelector('.u235-sm ol'), rt = root.querySelector('.u235-rt'), sl = root.querySelector('.u235-sl');
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var P = o.sentences, S = o.points.slice(), timers = [];
    root.querySelector('b').textContent = o.title;
    root.querySelector('.u235-mt').textContent = o.meta;
    sl.textContent = S.length + ' 条关键';
    rt.textContent = P.length + ' 条分享';
    var SP = P.map(function (p) {
      var s = document.createElement('span');
      s.innerHTML = '<i class="app-who" style="color:var(--' + (p.me ? 'me' : 'them') + ')">' + esc(p.name) + '</i>' + esc(p.text) + ' ';
      tx.appendChild(s); return s;
    });
    var gen = 0;
    function later(g, ms, fn) { timers.push(setTimeout(function () { if (g === gen && root.isConnected) fn(); }, rm ? 0 : ms)); }
    function plain() {
      ol.innerHTML = S.map(function () { return '<li></li>'; }).join('');
      Array.prototype.forEach.call(ol.children, function (li, n) { li.textContent = S[n]; });
    }
    function write(g) {
      ol.innerHTML = '';
      var L = S.map(function () { var li = document.createElement('li'); ol.appendChild(li); return li; }), i = 0, k = 0;
      if (rm) { L.forEach(function (li, n) { li.textContent = S[n]; }); if (o.onTyped) o.onTyped(); return; }
      (function step() {
        if (g !== gen) return;
        if (i >= S.length) { L.forEach(function (li) { li.classList.remove('u235-cu'); }); if (o.onTyped) o.onTyped(); return; }
        L.forEach(function (li, n) { li.classList.toggle('u235-cu', n === i); });
        k++; L[i].textContent = S[i].slice(0, k);
        if (k >= S[i].length) { i++; k = 0; timers.push(setTimeout(step, 160)); } else timers.push(setTimeout(step, 22));
      })();
    }
    go.addEventListener('click', function () {
      var g = ++gen; go.disabled = true;
      var H = tx.offsetHeight, ms = 1700, t0 = performance.now();
      if (!rm) {
        sw.style.opacity = 1;
        (function f(now) {
          if (g !== gen) return;
          var q = Math.min(1, (now - t0) / ms);
          sw.style.transform = 'translateY(' + (q * (H + 46)).toFixed(1) + 'px)';
          SP.forEach(function (s, i) { if (P[i].key && s.offsetTop + 8 < q * H) s.classList.add('is-hl'); });
          if (q < 1) requestAnimationFrame(f); else sw.style.opacity = 0;
        })(t0);
      } else SP.forEach(function (s, i) { if (P[i].key) s.classList.add('is-hl'); });
      later(g, ms + 250, function () { root.classList.add('is-sum', 'is-done'); rt.textContent = S.length + ' 条关键'; tg.textContent = '查看原文'; go.disabled = false; if (o.onDone) o.onDone(); });
      later(g, ms + 650, function () { write(g); });
    });
    tg.addEventListener('click', function () {
      var sum = !root.classList.contains('is-sum');
      root.classList.toggle('is-sum', sum);
      tg.textContent = sum ? '查看原文' : '查看关键记录';
      rt.textContent = sum ? S.length + ' 条关键' : P.length + ' 条分享';
    });
    if (o.done) { root.classList.add('is-sum', 'is-done'); tg.textContent = '查看原文'; plain(); }
    return {
      setPoints: function (points) { S = points.slice(); sl.textContent = S.length + ' 条关键'; if (root.classList.contains('is-sum')) plain(); else { root.classList.add('is-sum', 'is-done'); tg.textContent = '查看原文'; rt.textContent = S.length + ' 条关键'; plain(); } },
      destroy: function () { gen++; timers.forEach(clearTimeout); }
    };
  }
};
