/* Lucian UX/UI Prompt #350 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#350 */
window.Lucian = window.Lucian || {};
// 封存今天的开关。原元素是「分享 / 设为私密」的锁：锁开 = 已分享。
// 这里反过来用：锁合上 = 今天已封存。两段动画原样保留，只是对调了触发时机。
Lucian.seal = {
  html: function (o) {
    var av = o.people.map(function (p, i) {
      return '<span class="u350-av' + (p.on ? ' is-on' : '') + '" style="--i:' + i + ';--a:' + p.a + ';--b:' + p.b + '"></span>';
    }).join('');
    return '<div class="ux u350">' +
      '<button class="u350-lk" type="button" aria-label="封存今天" aria-pressed="false">' +
      '<span class="u350-ring" aria-hidden="true"></span>' +
      '<svg viewBox="0 0 96 112" aria-hidden="true"><path class="u350-sh" d="M28 70 V40 a20 20 0 0 1 40 0 V60"/><g class="u350-bd"><rect x="12" y="52" width="72" height="56" rx="16"/><g class="u350-kh"><circle cx="48" cy="76" r="7"/><rect x="45" y="78" width="6" height="13" rx="3"/></g></g></svg>' +
      '</button>' +
      '<p class="u350-f"></p>' +
      '<p class="u350-st"><i class="u350-tag"></i><i class="u350-tag u350-tag2"></i><span class="u350-ds"></span></p>' +
      '<div class="u350-ppl" aria-hidden="true">' + av + '</div>' +
      '</div>';
  },
  mount: function (root, o) {
    o = o || {};
    var lk = root.querySelector('.u350-lk'), sh = root.querySelector('.u350-sh'), bd = root.querySelector('.u350-bd'), kh = root.querySelector('.u350-kh');
    var tags = root.querySelectorAll('.u350-tag'), tag = tags[0], tag2 = tags[1], ds = root.querySelector('.u350-ds'), av2 = root.querySelectorAll('.u350-av')[1];
    var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sealed = !!o.sealed, A = [];
    var UP = 'translateY(-15px)';
    function play(el, frames, opt) { if (rm || !el.animate) { el.style.transform = frames[frames.length - 1].transform; return; } var a = el.animate(frames, Object.assign({ fill: 'forwards' }, opt)); A.push(a); }
    root.querySelector('.u350-f').textContent = o.title || '';

    function sync(them) {
      tag.textContent = sealed ? '我已封存' : '我还在写';
      if (tag2) tag2.textContent = them ? 'TA 已封存' : 'TA 还在写';
      ds.textContent = sealed ? '今天写完了，随时可以解除封存继续写' : '写完了就点一下锁，告诉 TA 你今天写完了';
      lk.setAttribute('aria-pressed', String(sealed));
      lk.setAttribute('aria-label', sealed ? '解除封存' : '封存今天');
      root.classList.toggle('is-open', sealed);
      if (av2) av2.classList.toggle('is-on', !!them);
    }
    function pose(anim) {
      var D = anim ? 1 : 0;
      if (sealed) {
        play(sh, [{ transform: UP }, { transform: 'translateY(-21px)', offset: 0.25 }, { transform: 'translateY(1.5px)', offset: 0.75 }, { transform: 'none' }], { duration: 440 * D, easing: 'cubic-bezier(.5,0,.4,1)' });
        play(bd, [{ transform: 'none', offset: 0 }, { transform: 'none', offset: 0.62 }, { transform: 'translateY(2px) scale(1.04,.94)', offset: 0.78 }, { transform: 'none' }], { duration: 560 * D });
        play(kh, [{ transform: 'rotate(-90deg)' }, { transform: 'none' }], { duration: 220 * D, delay: 380 * D, easing: 'cubic-bezier(.4,0,.2,1)' });
        if (anim && !rm) { root.classList.remove('is-pulse'); void root.offsetWidth; root.classList.add('is-pulse'); }
      } else {
        var cur = getComputedStyle(kh).transform;
        play(kh, [{ transform: cur === 'none' ? 'none' : cur }, { transform: 'rotate(-90deg)' }], { duration: 220 * D, easing: 'cubic-bezier(.4,0,.2,1)' });
        play(sh, [{ transform: 'none' }, { transform: 'translateY(-19px)', offset: 0.55 }, { transform: UP }], { duration: 480 * D, delay: 200 * D, easing: 'cubic-bezier(.2,.9,.3,1)' });
        play(bd, [{ transform: 'none' }, { transform: 'translateY(2px) scale(1.02,.97)', offset: 0.3 }, { transform: 'none' }], { duration: 360 * D, delay: 200 * D, easing: 'ease-out' });
      }
    }
    lk.addEventListener('click', function () {
      sealed = !sealed;
      A.forEach(function (a) { if (a.commitStyles) a.commitStyles(); a.cancel(); }); A = [];
      sync(o.them ? !!o.them() : false);
      pose(true);
      if (o.onChange) o.onChange(sealed);
    });
    root.addEventListener('animationend', function () { root.classList.remove('is-pulse'); });

    sync(o.them ? !!o.them() : false);
    pose(false);                                               // 先摆好当前的姿势，不播动画
    return {
      get sealed() { return sealed; },
      destroy: function () { A.forEach(function (a) { a.cancel(); }); }
    };
  }
};
