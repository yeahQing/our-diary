/* Lucian UX/UI Prompt #440 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#440 */
window.Lucian = window.Lucian || {};
// 首次进入的空状态：文件夹轻轻漂浮；按下按钮，一张纸落进文件夹、文件夹弹一下、迸出几点星光。
// 原元素按下即「创建第一个项目」，这里改成「写下第一条」，由页面决定按下后做什么。
Lucian.empty = {
  html: function () {
    return '<div class="ux u440">' +
      '<div class="u440-ill" aria-hidden="true"><svg class="u440-il" viewBox="0 0 160 120">' +
      '<ellipse class="sh" cx="80" cy="116" rx="50" ry="5"/>' +
      '<path class="sp" d="M138 22l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z"/>' +
      '<path class="sp" d="M20 40l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z"/>' +
      '<path class="sp" d="M128 70l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>' +
      '<g class="fol"><path class="bk" d="M28 34a8 8 0 0 1 8-8h22a6 6 0 0 1 4.6 2.2l4.6 5.8H124a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z"/>' +
      '<g class="doc"><rect class="p" x="50" y="24" width="60" height="58" rx="6"/><rect class="hd" x="57" y="31" width="20" height="5" rx="2.5"/><rect class="ln" x="57" y="42" width="44" height="3.5" rx="1.75"/><rect class="ln" x="57" y="50" width="36" height="3.5" rx="1.75"/></g>' +
      '<path class="fr" d="M22 56a8 8 0 0 1 8-8h100a8 8 0 0 1 8 8.6l-4.4 44a8 8 0 0 1-8 7.4H34.4a8 8 0 0 1-8-7.4z"/>' +
      '<path class="fh" d="M30 48h100a8 8 0 0 1 8 8.6l-.3 3H22.1l-.1-3.6A8 8 0 0 1 30 48z"/></g></svg>' +
      '<span class="u440-burst"><i style="--a:-60deg;--c:var(--ux-warn)"></i><i style="--a:-25deg;--c:var(--ux-mint)"></i><i style="--a:10deg;--c:var(--ux-accent-2)"></i><i style="--a:45deg;--c:var(--ux-warn)"></i><i style="--a:-95deg;--c:var(--ux-accent)"></i><i style="--a:80deg;--c:var(--ux-mint)"></i></span></div>' +
      '<div class="u440-h"><b></b><b aria-hidden="true"></b></div>' +
      '<button type="button" class="u440-go"></button><p class="u440-live" role="status"></p></div>';
  },
  mount: function (root, o) {
    o = o || {};
    var hs = root.querySelectorAll('.u440-h b'), go = root.querySelector('.u440-go'), live = root.querySelector('.u440-live');
    var T = { empty: o.empty || '', done: o.done || '', create: o.create || '', open: o.open || o.create || '' };
    var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    hs[0].textContent = T.empty; hs[1].textContent = T.done;
    var done = false;
    function sync() {
      root.classList.toggle('is-done', done);
      hs[0].setAttribute('aria-hidden', done ? 'true' : 'false'); hs[1].setAttribute('aria-hidden', done ? 'false' : 'true');
      go.innerHTML = PLUS + '<span>' + (done ? T.open : T.create) + '</span>';
    }
    go.addEventListener('click', function () {
      if (o.onGo && o.onGo(done) === false) return;
      if (done) { root.classList.remove('is-done'); void root.offsetWidth; }
      done = true;
      sync();
      live.textContent = T.done;
    });
    sync();
  }
};
