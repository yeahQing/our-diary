/* Lucian UX/UI Prompt #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#333 */
window.Lucian = window.Lucian || {};
// 按住录音。原元素自带一个输入条，这里改成挂在「今日」页输入条（#078 的 u078-bar）上，
// 输入条要同时带 u333 类，并提供 .u333-rec / .u333-cx / .u333-trash / .u333-bl / .u333-mic 这几个节点。
Lucian.recorder = function (root, hooks) {
  hooks = hooks || {};
  var mic = root.querySelector('.u333-mic'), tm = root.querySelector('.u333-tm'), wv = root.querySelector('.u333-wv');
  var trash = root.querySelector('.u333-trash'), lid = trash.querySelector('.lid'), blob = root.querySelector('.u333-bl');
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rec = false, t0 = 0, iv = 0, sx = 0, k = 1, lv = 0, bars = [], canceled = false, TT = 0;
  function fmt(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function start(e) {
    if (hooks.canRecord && !hooks.canRecord()) return false;    // 输入框里有内容时这个按钮是「发送」
    rec = true; canceled = false; t0 = performance.now(); bars = [];
    wv.textContent = '';
    var r = root.getBoundingClientRect(); k = root.offsetWidth / (r.width || 1); sx = e.clientX;
    root.classList.add('is-rec');
    root.style.setProperty('--dx', '0px'); root.style.setProperty('--o', 1);
    if (hooks.onStart) hooks.onStart();
    iv = setInterval(function () {
      if (!root.isConnected || !rec) { clearInterval(iv); return; }
      var s = (performance.now() - t0) / 1000;
      tm.textContent = fmt(s);
      lv += ((0.25 + Math.random() * 0.75) * (Math.sin(s * 5) * 0.3 + 0.7) - lv) * 0.5;
      mic.style.setProperty('--lv', lv.toFixed(2));
      var b = document.createElement('b');
      b.style.height = Math.max(3, lv * 26).toFixed(0) + 'px';
      wv.appendChild(b); bars.push(lv);
      if (wv.children.length > 60) wv.removeChild(wv.firstChild);
    }, 70);
    return true;
  }
  function stop(send) {
    if (!rec) return;
    rec = false; clearInterval(iv);
    root.classList.remove('is-rec');
    root.style.setProperty('--dx', '0px');
    var dur = (performance.now() - t0) / 1000, ok = send && dur > 0.5;
    if (ok && hooks.onDone) hooks.onDone(dur, bars.slice());
    if (send && !ok && hooks.onTooShort) hooks.onTooShort();
    if (hooks.onEnd) hooks.onEnd(ok);
  }
  function cancel() {
    if (canceled) return;
    canceled = true;
    stop(false);
    root.classList.add('is-trash'); clearTimeout(TT);
    var D = rm ? 0 : 1300;
    // 原元素的输入条宽 312px，按钮中心在 290px 处，录音色块从 130px 处飞出。
    // 这里的输入条更宽，按按钮的实际位置把横向坐标等比换算，纵向坐标和时长不变。
    var f = (mic.offsetLeft + mic.offsetWidth / 2 - 160) / 130 || 1;
    var X = function (n) { return (n * f).toFixed(0) + 'px'; };
    if (!rm && trash.animate) {
      trash.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none', offset: 0.18 }, { opacity: 1, transform: 'none', offset: 0.6 }, { opacity: 1, transform: 'rotate(-8deg)', offset: 0.65 }, { opacity: 1, transform: 'rotate(7deg)', offset: 0.71 }, { opacity: 1, transform: 'rotate(-3deg)', offset: 0.77 }, { opacity: 1, transform: 'none', offset: 0.84 }, { opacity: 0, transform: 'translateY(26px)' }], { duration: D, easing: 'ease-out' });
      lid.animate([{ transform: 'none' }, { transform: 'none', offset: 0.1 }, { transform: 'rotate(-40deg)', offset: 0.24 }, { transform: 'rotate(-40deg)', offset: 0.52 }, { transform: 'rotate(5deg)', offset: 0.58 }, { transform: 'none', offset: 0.63 }, { transform: 'none' }], { duration: D });
      blob.animate([{ opacity: 0, transform: 'translate(' + X(130) + ',0) scale(1.2)' }, { opacity: 1, transform: 'translate(' + X(118) + ',-14px) scale(1.15) rotate(-8deg)', offset: 0.12 }, { opacity: 1, transform: 'translate(' + X(64) + ',-52px) scale(.95) rotate(-20deg)', offset: 0.5 }, { opacity: 1, transform: 'translate(' + X(1) + ',-14px) scale(.6) rotate(-35deg)', offset: 0.86 }, { opacity: 0, transform: 'translate(' + X(1) + ',2px) scale(.3) rotate(-40deg)' }], { duration: 620, delay: 140, easing: 'cubic-bezier(.3,0,.6,1)' });
    }
    if (hooks.onCancel) hooks.onCancel();
    TT = setTimeout(function () { if (root.isConnected) root.classList.remove('is-trash'); }, D);
  }
  mic.addEventListener('pointerdown', function (e) {
    if (!start(e)) return;
    e.preventDefault();
    try { mic.setPointerCapture(e.pointerId); } catch (er) { }
  });
  mic.addEventListener('pointermove', function (e) {
    if (!rec) return;
    var dx = Math.min(0, (e.clientX - sx) * k);
    root.style.setProperty('--dx', Math.max(-120, dx).toFixed(0) + 'px');
    root.style.setProperty('--o', Math.max(0, 1 + dx / 90).toFixed(2));
    if (dx < -100) cancel();
  });
  mic.addEventListener('pointerup', function () { stop(true); });
  mic.addEventListener('pointercancel', function () { stop(false); });
  mic.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && !rec && !e.repeat) { if (start({ clientX: 0 })) e.preventDefault(); }
    if (e.key === 'Escape' && rec) cancel();
  });
  mic.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') stop(true); });
  return { destroy: function () { rec = false; clearInterval(iv); clearTimeout(TT); root.classList.remove('is-rec', 'is-trash'); } };
};
