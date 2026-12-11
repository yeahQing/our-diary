/* Lucian UX/UI Prompt #380 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#380 */
window.Lucian = window.Lucian || {};
// 心情滑块：拖动时脸连续变化，最左皱眉、中间平嘴、最右咧嘴笑到眼睛弯成月牙还带腮红，背景跟着变色，
// 文字标签滚到对应档位；按下按钮，脸点一下头，一行字顶替标签浮出来。
// 原元素是「这单还满意吗」的满意度打分，这里换成「今天心情怎么样」，档位文字由页面传入。
Lucian.mood = {
  html: function () {
    return '<div class="ux u380">' +
      '<p class="u380-q"></p>' +
      '<svg class="u380-face" viewBox="0 0 132 132" aria-hidden="true">' +
      '<circle class="hd" cx="66" cy="66" r="62"/>' +
      '<ellipse class="ck" cx="34" cy="82" rx="11" ry="7"/><ellipse class="ck" cx="98" cy="82" rx="11" ry="7"/>' +
      '<path class="ft br l"/><path class="ft br r"/>' +
      '<ellipse class="ey l" cx="46" cy="60" rx="6" ry="8"/><ellipse class="ey r" cx="86" cy="60" rx="6" ry="8"/>' +
      '<path class="ft ea" d="M37 63 Q46 52 55 63 M77 63 Q86 52 95 63"/>' +
      '<path class="ft mo"/>' +
      '<defs><clipPath class="mc"><path class="mp"/></clipPath></defs>' +
      '<ellipse class="tg" cx="66" rx="11" ry="7"/>' +
      '</svg>' +
      '<div class="u380-lb" aria-hidden="true"><span class="u380-lbs"></span></div>' +
      '<p class="u380-ty" role="status"></p>' +
      '<div class="u380-sl"><input class="u380-r" type="range" min="0" max="100" value="55" aria-label="心情"></div>' +
      '<button class="u380-send" type="button"></button>' +
      '</div>';
  },
  mount: function (root, o) {
    o = o || {};
    var r = root.querySelector('.u380-r'), face = root.querySelector('.u380-face'), lbs = root.querySelector('.u380-lbs'), ty = root.querySelector('.u380-ty');
    var mo = face.querySelector('.mo'), bl = face.querySelector('.br.l'), br = face.querySelector('.br.r'), el = face.querySelector('.ey.l'), er = face.querySelector('.ey.r'), cks = face.querySelectorAll('.ck');
    var ea = face.querySelector('.ea'), tg = face.querySelector('.tg'), mp = face.querySelector('.mp'), mc = face.querySelector('.mc');
    var cid = 'u380' + Math.random().toString(36).slice(2, 7); mc.id = cid; tg.setAttribute('clip-path', 'url(#' + cid + ')');
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LABELS = o.labels || ['很糟', '不太好', '一般', '还不错', '超棒'];
    root.querySelector('.u380-q').textContent = o.title || '';
    root.querySelector('.u380-send').textContent = o.send || '';
    lbs.innerHTML = LABELS.map(function () { return '<span></span>'; }).join('');
    Array.prototype.forEach.call(lbs.children, function (s, i) { s.textContent = LABELS[i]; });
    var shown = o.value != null ? o.value : 55, target = shown, raf = 0, lastStep = -1;
    r.value = shown;
    function mix(a, b, t) { return a + (b - a) * t; }
    function hex(c1, c2, t) {
      var a = [parseInt(c1.slice(1, 3), 16), parseInt(c1.slice(3, 5), 16), parseInt(c1.slice(5, 7), 16)], b = [parseInt(c2.slice(1, 3), 16), parseInt(c2.slice(3, 5), 16), parseInt(c2.slice(5, 7), 16)];
      return 'rgb(' + a.map(function (v, i) { return Math.round(mix(v, b[i], t)); }).join(',') + ')';
    }
    function cl(x) { return Math.max(0, Math.min(1, x)); }
    function draw(v) {
      var t = v / 100;
      var tilt = t < 0.5 ? mix(9, 0, t / 0.5) : 0, by = 40 - Math.max(0, t - 0.5) * 12, arc = t > 0.5 ? -(t - 0.5) * 9 : 0;
      bl.setAttribute('d', 'M34 ' + (by - tilt).toFixed(1) + ' Q45 ' + (by + arc).toFixed(1) + ' 56 ' + (by + tilt).toFixed(1));
      br.setAttribute('d', 'M98 ' + (by - tilt).toFixed(1) + ' Q87 ' + (by + arc).toFixed(1) + ' 76 ' + (by + tilt).toFixed(1));
      var sq = cl((t - 0.6) / 0.2), happy = t >= 0.8;
      [el, er].forEach(function (e) { e.setAttribute('ry', mix(8, 2.2, sq).toFixed(2)); e.setAttribute('rx', mix(6, 7.5, sq).toFixed(2)); e.setAttribute('opacity', happy ? 0 : 1); });
      ea.setAttribute('opacity', happy ? 1 : 0);
      var curve = mix(-16, 14, cl(t / 0.68)), w = mix(20, 27, t), y = mix(98, 90, t), open = cl((t - 0.68) / 0.28);
      var cu = mix(curve, 6, open), clw = mix(cu, 46, open), wl = w + open * 3;
      var md = 'M' + (66 - wl).toFixed(1) + ' ' + y.toFixed(1) + ' Q66 ' + (y + cu).toFixed(1) + ' ' + (66 + wl).toFixed(1) + ' ' + y.toFixed(1) + ' C' + (66 + wl * 0.8).toFixed(1) + ' ' + (y + clw * 0.68).toFixed(1) + ' ' + (66 - wl * 0.8).toFixed(1) + ' ' + (y + clw * 0.68).toFixed(1) + ' ' + (66 - wl).toFixed(1) + ' ' + y.toFixed(1) + 'Z';
      mo.setAttribute('d', md); mp.setAttribute('d', md);
      tg.setAttribute('cy', (y + clw * 0.44).toFixed(1)); tg.setAttribute('rx', (wl * 0.46).toFixed(1)); tg.setAttribute('opacity', cl((open - 0.3) * 2.5).toFixed(2));
      cks.forEach(function (c) { c.setAttribute('opacity', Math.max(0, (t - 0.5) * 1.6).toFixed(2)); });
      root.style.setProperty('--bg', t < 0.5 ? hex('#FF8787', '#FFD43B', t * 2) : hex('#FFD43B', '#69DB7C', (t - 0.5) * 2));
      var step = Math.min(4, Math.floor(t * 5));
      if (step !== lastStep) {
        lastStep = step;
        Array.prototype.forEach.call(lbs.children, function (s) { s.style.transform = 'translateY(' + (-26 * step) + 'px)'; });
        r.setAttribute('aria-valuetext', LABELS[step]);
      }
    }
    function tick() {
      raf = 0;
      if (!root.isConnected) return;
      shown += (target - shown) * 0.25;
      if (Math.abs(target - shown) < 0.2) shown = target; else raf = requestAnimationFrame(tick);
      draw(shown);
    }
    r.addEventListener('input', function () { target = +r.value; if (rm) { shown = target; draw(shown); } else if (!raf) raf = requestAnimationFrame(tick); });
    root.querySelector('.u380-send').addEventListener('click', function () {
      ty.textContent = o.thanks || '';
      root.classList.remove('is-sent'); void root.offsetWidth; root.classList.add('is-sent');
      if (!rm && face.animate) face.animate([{ transform: 'none' }, { transform: 'translateY(8px) rotate(-3deg)', offset: 0.3 }, { transform: 'translateY(-4px)', offset: 0.6 }, { transform: 'translateY(6px)', offset: 0.8 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
      if (o.onSend) o.onSend(LABELS[Math.min(4, Math.floor(shown / 100 * 5))], Math.min(4, Math.floor(shown / 100 * 5)));
    });
    draw(shown);
    return { destroy: function () { cancelAnimationFrame(raf); } };
  }
};
