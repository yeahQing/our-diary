/* Lucian UX/UI Prompt #042 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#042 */
window.Lucian = window.Lucian || {};
// 分步引导：按「下一步」，进度线填充到下一个圆圈，走过的步骤变成对勾；内容朝前进的方向滑入；
// 最后一步的按钮换成别的文字。原元素固定 4 步、内容写死，这里步骤数和每一步的内容由页面传入。
Lucian.wizard = {
  html: function (steps) {
    return '<div class="ux u042">' +
      '<ol class="u042-steps" aria-label="设置步骤"><li class="u042-line" aria-hidden="true"><i></i></li>' +
      steps.map(function (s, i) {
        return '<li class="u042-st"><button class="u042-dot" type="button" tabindex="-1"><span>' + (i + 1) + '</span><svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.4"/></svg></button><small>' + s.label + '</small></li>';
      }).join('') +
      '</ol>' +
      '<div class="u042-view" aria-live="polite">' + steps.map(function (s) { return '<section class="u042-pane">' + s.html + '</section>'; }).join('') + '</div>' +
      '<div class="u042-foot"><button class="u042-b u042-prev" type="button">上一步</button><button class="u042-b u042-next" type="button">下一步</button></div>' +
      '</div>';
  },
  mount: function (root, o) {
    o = o || {};
    var sts = Array.prototype.slice.call(root.querySelectorAll('.u042-st'));
    var panes = Array.prototype.slice.call(root.querySelectorAll('.u042-pane'));
    var line = root.querySelector('.u042-line i');
    var prev = root.querySelector('.u042-prev'), next = root.querySelector('.u042-next');
    var N = panes.length, cur = -1;
    function go(i) {
      if (i < 0 || i > N - 1 || i === cur) return;
      var dir = i > cur ? 1 : -1;
      panes.forEach(function (p, k) {
        p.classList.toggle('on', k === i);
        p.setAttribute('aria-hidden', String(k !== i));
        p.style.opacity = k === i ? '1' : '0';
        p.style.transform = k === i ? 'none' : 'translateX(' + (k < i ? -40 : 40) + '%)';
        if (k === i && cur >= 0) {
          p.style.transition = 'none';
          p.style.transform = 'translateX(' + (dir * 40) + '%)'; p.style.opacity = '0';
          void p.offsetWidth;
          p.style.transition = '';
          p.style.transform = 'none'; p.style.opacity = '1';
        }
      });
      cur = i;
      sts.forEach(function (s, k) {
        s.classList.toggle('done', k < i);
        s.classList.toggle('cur', k === i);
        var d = s.querySelector('.u042-dot');
        d.tabIndex = k < i ? 0 : -1;
        d.setAttribute('aria-label', '第 ' + (k + 1) + ' 步，' + s.querySelector('small').textContent + (k < i ? '，已完成，按下可返回' : k === i ? '，当前步骤' : ''));
        if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      line.parentNode.style.setProperty('--p', (i / (N - 1)).toFixed(3));
      prev.setAttribute('aria-disabled', String(i === 0));
      root.classList.toggle('is-last', i === N - 1);
      next.textContent = i === N - 1 ? (o.last || '开始') : '下一步';
      if (o.onChange) o.onChange(i);
    }
    next.addEventListener('click', function () {
      if (cur === N - 1) { if (o.onFinish) o.onFinish(); return; }
      go(cur + 1);
    });
    prev.addEventListener('click', function () { if (cur > 0) go(cur - 1); });
    sts.forEach(function (s, k) { s.querySelector('.u042-dot').addEventListener('click', function () { if (k < cur) go(k); }); });
    // 面板里的选项片沿用原元素的 .u042-chips span，这里让它们可以点、可以用键盘选
    root.addEventListener('click', function (e) {
      var c = e.target.closest('.u042-chips span');
      if (!c) return;
      var box = c.parentNode, multi = box.hasAttribute('data-multi'), on = c.classList.contains('on');
      if (!multi) Array.prototype.forEach.call(box.children, function (x) { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      c.classList.toggle('on', !on); c.setAttribute('aria-checked', String(!on));
      if (o.onChip) o.onChip(box.getAttribute('data-name'), c.getAttribute('data-v'), c.classList.contains('on'));
    });
    root.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.u042-chips span')) { e.preventDefault(); e.target.click(); }
    });
    go(0);
    return { go: go, index: function () { return cur; } };
  }
};
