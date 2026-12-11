/* 两人日记 · 设计稿组装
   把移植过来的 Lucian 元素（el-NNN.js）接到真实的页面和数据上。
   数据全部来自 data.js 的模拟内容，不访问网络，也没有后端。 */
(function () {
  'use strict';
  var D = window.DATA, L = window.Lucian;
  var esc = L.chat.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function clock(d) { d = d || new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dur(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); }
  function md(d) { return d.m + '月' + d.d + '日'; }
  function full(d) { return d.y + '年' + d.m + '月' + d.d + '日 · ' + d.week; }
  function who(e) { return e.a === 'me' ? D.me.name : D.them.name; }

  var NOW = new Date(), TODAY = keyOf(NOW);
  var phone = $('#phone'), pages = $('#pages');
  var state = { page: 0, seq: 0, dirtyMem: true, editing: null, curDay: null, editingKeys: false, colors: { me: 0, them: 0 } };
  var byKey = {};
  // 专属色：[名称, 浅色主题下, 深色主题下]
  var COLORS = {
    me: [['陶土', '#B8523F', '#F2A58A'], ['柿子', '#C26A22', '#F5B56A'], ['莓果', '#B03F72', '#F49AC0'], ['黛蓝', '#4E5F9C', '#A9B6F2']],
    them: [['鼠尾草', '#4F8F79', '#8FD0B8'], ['海雾', '#3A78AD', '#8FC2F2'], ['紫藤', '#7359AA', '#C3B0F0'], ['芥末', '#9C7A1F', '#E6C56A']]
  };

  /* ---------- 数据 ---------- */
  var days = D.build(NOW);
  days.forEach(function (d) {
    byKey[d.key] = d;
    if (d.quote && d.keys) d.keys.push(d.quote);           // 金句作为关键记录的最后一条
    d.entries.forEach(function (e) { e.photos = (e.photos || []).map(function (p) { return typeof p === 'number' ? D.PHOTOS[p] : p; }); });
  });
  function todayDay() { return byKey[TODAY]; }
  function ensureToday() { return todayDay(); }
  function markMem() { state.dirtyMem = true; if (state.page === 1) buildMemories(); }
  function dayPhotos(day) { var out = []; day.entries.forEach(function (e) { (e.photos || []).forEach(function (p) { out.push(p); }); }); return out; }

  /* ---------- 图标 ---------- */
  var ICON = {
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10.5h16"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1"/></svg>',
    cloud: '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M7 16.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 7.6 4.5 4.5 0 0 0 7 16.5z"/></svg>',
    users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 20c.7-3.6 3.2-5.5 6.2-5.5s5.5 1.9 6.2 5.5"/><circle cx="17" cy="9.6" r="2.7"/><path d="M16.6 14.6c2.5.4 4.2 2.1 4.7 5.4"/></svg>',
    moon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.2"/></svg>'
  };

  /* ---------- 主题（#219） ---------- */
  var rootEl = document.documentElement;
  function mode() { return rootEl.getAttribute('data-theme') || 'auto'; }
  function isDark() { return mode() === 'dark' || (mode() === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  function applyColors() {
    var k = isDark() ? 2 : 1, m = COLORS.me[state.colors.me], t = COLORS.them[state.colors.them];
    phone.style.setProperty('--me', m[k]); phone.style.setProperty('--me-soft', m[k] + '22');
    phone.style.setProperty('--them', t[k]); phone.style.setProperty('--them-soft', t[k] + '22');
  }
  function setTheme(v, keep) {
    if (v === 'auto') rootEl.removeAttribute('data-theme'); else rootEl.setAttribute('data-theme', v);
    if (!keep) { try { localStorage.setItem('diary-theme', v); } catch (e) { } }
    $$('[data-theme-opt]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-theme-opt') === v); });
    applyColors();
  }
  try { var savedTheme = localStorage.getItem('diary-theme'); if (savedTheme) setTheme(savedTheme, true); } catch (e) { }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyColors);

  /* ---------- 全局：轻提示、照片大图、底部导航 ---------- */
  $('#toasts').innerHTML = '<div class="ux u435"><section class="u435-rg" aria-label="通知"></section></div>';
  var toastApi = L.toast($('.toasts .u435'), {});
  function toast(msg) { toastApi.show(typeof msg === 'string' ? { text: msg } : msg); }

  var lbBox = $('#lightbox');
  lbBox.innerHTML = L.lightbox.html();
  var lb = L.lightbox.mount($('.u061', lbBox), { fullRadius: window.innerWidth >= 900 ? '40px' : '0px' });
  function wirePhotos(scope, photos) {
    if (!photos || !photos.length) return;
    var list = photos.map(function (p) { return Object.assign({}, p); });
    $$('[data-ph]', scope).forEach(function (btn, i) { if (list[i]) lb.wire(btn, function () { return list; }, list[i]); });
  }

  var NAMES = ['today', 'memories', 'us'];
  var tabs, cmp, save, stream, flow, emptyBox, mem, curSum, closeDetail = null;
  function showPage(i) {
    state.page = i;
    phone.setAttribute('data-page', NAMES[i]);
    $$('.page', pages).forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    if (i === 1 && state.dirtyMem) buildMemories();
    markDock(['today', 'mem', 'us'][i]);
  }

  /* ================= 今日 ================= */
  function wxIcon(w) { return /^晴/.test(w) ? '☀️' : /^多云/.test(w) ? '⛅' : /^阴/.test(w) ? '☁️' : /^小雨/.test(w) ? '🌦️' : /雨/.test(w) ? '🌧️' : /^雾/.test(w) ? '🌫️' : '☁️'; }
  function seedBars(id, n) { var s = 0, out = []; for (var i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 9973; for (i = 0; i < n; i++) { s = (s * 77 + 13) % 9973; out.push(0.25 + (s % 100) / 100 * 0.75); } return out; }

  function entryHtml(e) {
    if (e.type === 'voice') {
      var bars = e.bars && e.bars.length ? e.bars : seedBars(e.id, 18);
      return '<span class="u078-bub u333-vm" role="button" tabindex="0" aria-label="语音 ' + dur(e.dur) + '，点按播放">' +
        '<i aria-hidden="true"></i><span class="w" aria-hidden="true">' + bars.map(function (v) { return '<b style="height:' + Math.max(3, v * 20).toFixed(0) + 'px"></b>'; }).join('') + '</span>' +
        '<span>' + dur(e.dur) + '</span>' + (e.text ? '<small>' + esc(e.text) + '</small>' : '') + '</span>';
    }
    if (e.photos && e.photos.length) {
      return '<span class="u078-bub is-photo"><span class="app-ph ' + (e.photos.length === 1 ? 'n1' : 'n2') + '">' +
        e.photos.map(function (p, i) { return '<button type="button" data-ph="' + i + '" aria-label="查看照片"></button>'; }).join('') + '</span>' +
        (e.text ? '<span class="app-cap">' + esc(e.text) + '</span>' : '') + '</span>';
    }
    return '<span class="u078-bub">' + esc(e.text) + (e.loc ? '<small class="app-loc">📍 ' + esc(e.loc) + '</small>' : '') + '</span>';
  }
  function makeRow(e, animate) {
    var m = L.chat.row({ me: e.a === 'me', hm: e.hm, html: entryHtml(e), entry: e, animate: animate, onEdit: startEdit });
    if (e.late) { m.classList.add('app-late'); m.title = '这是后来补记的内容'; }
    wirePhotos(m, e.photos);
    return m;
  }
  function scrollBottom() { requestAnimationFrame(function () { stream.scrollTop = stream.scrollHeight; }); }
  function renderStream() {
    var day = todayDay(), show = !(day && day.entries.length);
    flow.innerHTML = '';
    flow.hidden = show; emptyBox.hidden = !show;
    if (show) return;
    day.entries.forEach(function (e) { flow.appendChild(makeRow(e, false)); });
    scrollBottom();
  }
  function startEdit(m) { state.editing = m; cmp.setEdit(m); }

  function onSend(p) {
    var day = ensureToday();
    if (p.edit) {
      p.edit.text = p.text;
      var nm = makeRow(p.edit, true);
      if (state.editing && state.editing.parentNode) state.editing.parentNode.replaceChild(nm, state.editing);
      state.editing = null;
      toast('已修改'); save.edited(); markMem(); scrollBottom();
      return;
    }
    var t = clock();
    var picked = p.photos || [];
    var e = { id: 'u' + (++state.seq), a: 'me', type: p.voice ? 'voice' : (picked.length ? 'image' : 'text'), text: p.text, hm: t, loc: '',
      photos: picked.map(function (f) { return { url: f.url, t: '刚拍的照片', s: t + ' 发的' }; }), dur: p.dur || 0, bars: p.bars || null, late: 0 };
    day.entries.push(e);
    flow.hidden = false; emptyBox.hidden = true;
    flow.appendChild(makeRow(e, true));
    scrollBottom(); save.edited(); markMem();
  }

  function updateHd() {
    var day = todayDay();
    $('.app-date small').textContent = NOW.getFullYear() + '年' + (NOW.getMonth() + 1) + '月 · 周' + '日一二三四五六'.charAt(NOW.getDay());
    $('.app-date h1').textContent = NOW.getDate() + '日';
    $('.app-wx').textContent = (day ? day.weather : '') + ' · ' + D.me.city;
  }
  function updateChips() {
    var day = todayDay(), m = day ? day.mood[0] : 3;
    var chip = $('.cmp-mood');
    chip.textContent = D.MOOD_EMOJI[m] + ' ' + D.MOODS[m];
    chip.classList.toggle('is-on', !!(day && day.moodSet));
    $('.cmp-wx').textContent = wxIcon(day ? day.weather : '') + ' ' + (day ? day.weather : '');
  }
  function updateSeal() {
    var day = todayDay(), s = day ? day.sealed : { me: false, them: false };
    $('.app-seal-ic').innerHTML = s.me ? ICON.lock : ICON.unlock;
    $('.app-seal-tx').textContent = s.me ? (s.them ? '两人都已封存今天' : '我已封存 · TA 还在写') : (s.them ? 'TA 已封存 · 我还在写' : '今天还在记录，写完点这里封存');
    $('.app-mini.me').classList.toggle('is-on', !!s.me);
    $('.app-mini.them').classList.toggle('is-on', !!s.them);
    $('.app-seal').classList.toggle('is-done', !!(s.me && s.them));
  }
  function playVoice(v) {
    if (v.classList.contains('is-play')) { v.classList.remove('is-play'); clearTimeout(v._t); return; }
    v.classList.add('is-play');
    v._t = setTimeout(function () { v.classList.remove('is-play'); }, 2600);
  }

  function initToday() {
    var page = $('#page-today');
    page.innerHTML =
      '<header class="app-hd"><div class="app-date"><div><small></small><h1></h1></div><span class="app-wx"></span></div>' +
      '<button type="button" class="app-seal"><span class="app-seal-ic"></span><span class="app-seal-tx"></span><span class="app-minis" aria-hidden="true"><i class="app-mini me"></i><i class="app-mini them"></i></span></button></header>' +
      '<div class="app-stream" aria-live="polite"><div class="app-empty" hidden></div><div class="app-flow"></div></div>' +
      '<div class="ux u078 u333 cmp"><div class="cmp-chips">' +
      '<button type="button" class="app-chip cmp-mood" aria-label="今天的心情"></button>' +
      '<button type="button" class="app-chip cmp-wx" aria-label="天气"></button>' +
      '<span class="cmp-save">' + L.autosave.html() + '</span></div>' + L.chat.composer.html() + '</div>';

    stream = $('.app-stream', page); flow = $('.app-flow', page); emptyBox = $('.app-empty', page);
    emptyBox.innerHTML = L.empty.html();
    L.empty.mount($('.u440', emptyBox), { empty: '今天还没有记录', done: '好，从一句话开始', create: '写下第一条', open: '继续写',
      onGo: function () { setTimeout(function () { cmp.input.focus({ preventScroll: true }); }, 450); } });

    var cmpRoot = $('.cmp', page);
    cmp = L.chat.composer.mount(cmpRoot, { onSend: onSend });
    var sendBtn = $('.u078-send', cmpRoot);
    L.recorder(cmpRoot, {
      canRecord: function () { return !sendBtn.classList.contains('go'); },
      onStart: function () { cmp.input.blur(); },
      onDone: function (d, bars) { onSend({ voice: true, dur: d, bars: bars }); },
      onTooShort: function () { toast('说话时间太短，按住不放再试一次'); },
      onCancel: function () { toast('录音已取消'); },
      onEnd: function (ok) { if (ok) cmp.swallowOnce(); }
    });
    save = L.autosave.mount($('.app-save', page));

    $('.app-seal', page).addEventListener('click', function () { openSeal(this); });
    $('.cmp-mood', page).addEventListener('click', openMood);
    $('.cmp-wx', page).addEventListener('click', function () { toast('天气和位置在正式版里自动获取'); });
    stream.addEventListener('click', function (e) { var v = e.target.closest('.u333-vm'); if (v && !e.target.closest('button')) playVoice(v); });
    stream.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.u333-vm')) { e.preventDefault(); playVoice(e.target.closest('.u333-vm')); } });

    updateHd(); updateChips(); updateSeal(); renderStream();
  }

  /* ---------- 底部弹层 ---------- */
  var sheetEl = null, sheetBack = null;
  function openSheet(title, inner, backTo) {
    closeSheet(true);
    var el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = '<div class="sheet-scrim"></div><div class="sheet-box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="sheet-hd"><b>' + esc(title) + '</b><button type="button" class="sheet-x" aria-label="关闭"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9"/></svg></button></div>' + inner + '</div>';
    $('#sheets').appendChild(el);
    sheetEl = el; sheetBack = backTo || null;
    el.querySelector('.sheet-scrim').addEventListener('click', function () { closeSheet(); });
    el.querySelector('.sheet-x').addEventListener('click', function () { closeSheet(); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (sheetEl === el) el.classList.add('is-in'); }); });
    return el;
  }
  function closeSheet(instant) {
    var el = sheetEl; if (!el) return;
    sheetEl = null;
    if (instant) { el.remove(); return; }
    el.classList.remove('is-in');
    setTimeout(function () { el.remove(); }, 520);
    if (sheetBack && sheetBack.focus) sheetBack.focus({ preventScroll: true });
    sheetBack = null;
  }

  /* ---------- 封存今天（#350） ---------- */
  function openSeal(trigger) {
    var day = ensureToday();
    var el = openSheet('封存今天', L.seal.html({ title: md(day) + ' · ' + day.week, people: [{ on: true, a: 'var(--me)', b: 'var(--me-soft)' }, { on: day.sealed.them, a: 'var(--them)', b: 'var(--them-soft)' }] }) +
      '<p class="app-note">头像亮着的人已经封存今天。封存只是告诉 TA「我写完了」，之后随时能解除。</p>', trigger);
    var t = 0;
    L.seal.mount($('.u350', el), {
      sealed: day.sealed.me,
      them: function () { return day.sealed.them; },
      onChange: function (sealed) {
        day.sealed.me = sealed; updateSeal(); markMem();
        clearTimeout(t);
        t = setTimeout(function () {
          closeSheet();
          toast({ text: sealed ? '今天已封存' : '已解除封存，可以继续写', undone: sealed ? '已解除封存' : '已重新封存',
            onUndo: function () { day.sealed.me = !sealed; updateSeal(); markMem(); } });
        }, sealed ? 1250 : 800);
      }
    });
    $('.u350-lk', el).focus({ preventScroll: true });
  }

  /* ---------- 心情（#380） ---------- */
  function openMood() {
    var day = ensureToday();
    var el = openSheet('今天的心情', L.mood.html());
    L.mood.mount($('.u380', el), {
      title: '今天心情怎么样？', labels: D.MOODS.slice(1), send: '记下心情', thanks: '记下了！',
      value: (day.mood[0] - 1) * 20 + 10,
      onSend: function (label, step) { day.mood[0] = step + 1; day.moodSet = true; updateChips(); markMem(); setTimeout(closeSheet, 950); }
    });
  }

  /* ================= 回忆 ================= */
  function matchDay(day, q) {
    q = q.toLowerCase();
    var hay = day.entries.map(function (e) { return e.text || ''; }).concat(day.keys || []).join('\n').toLowerCase();
    return hay.indexOf(q) >= 0 || (day.m + '月' + day.d + '日').indexOf(q.replace(/\s/g, '')) >= 0;
  }
  function dayCardHtml(day) {
    var isToday = day.key === TODAY, keys = day.keys || [];
    var pts = keys.filter(function (k) { return k.charAt(0) !== '「'; }), quotes = keys.filter(function (k) { return k.charAt(0) === '「'; });
    var moods = day.mood.map(function (m) { return D.MOOD_EMOJI[m]; }).join('');
    var tag = isToday ? (day.sealed.me && day.sealed.them ? '已封存' : '记录中') : (day.backfill ? '补记' : '已封存');
    var photos = dayPhotos(day);
    return '<div class="u271-in" style="--c:' + (day.backfill ? 'var(--ux-warn)' : 'var(--ux-accent)') + '">' +
      '<span class="u271-dt' + (isToday ? ' is-new' : '') + '"></span>' +
      '<div class="u271-mt"><b>' + day.d + '日</b><span>· ' + day.week + ' · ' + moods + '</span><span class="u271-tg">' + tag + '</span>' + (isToday ? '<span class="u271-nw">今天</span>' : '') + '</div>' +
      '<h4>' + esc(pts[0] || keys[0] || '还没有生成关键记录') + '</h4>' +
      (pts.length > 1 ? '<ul class="app-ks">' + pts.slice(1).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul>' : '') +
      quotes.map(function (k) { return '<p class="app-quote">' + esc(k) + '</p>'; }).join('') +
      (photos.length ? '<div class="u271-im app-strip">' + photos.slice(0, 4).map(function (p, i) { return '<button type="button" data-ph="' + i + '" aria-label="查看照片"></button>'; }).join('') + '</div>' : '') +
      '<p class="app-meta">' + day.entries.length + ' 条分享 · ' + day.weather + '</p></div>';
  }
  function buildMemories() {
    var page = $('#page-memories');
    page.innerHTML = L.timeline.html({ tools:
      '<div class="app-tools"><label class="app-search">' + ICON.search + '<input type="search" placeholder="搜索回忆…" aria-label="搜索回忆"></label>' +
      '<button type="button" class="app-cal" aria-label="按月回溯">' + ICON.cal + '</button></div><p class="app-count" role="status"></p>' });
    $('.u271', page).classList.add('app-mem');
    var list = days.slice().reverse(), rows = [], lastM = '';
    list.forEach(function (day) {
      var mk = day.y + '-' + day.m;
      if (mk !== lastM) { lastM = mk; rows.push({ month: day.y + '年' + day.m + '月', count: list.filter(function (x) { return x.y === day.y && x.m === day.m; }).length }); }
      rows.push({ day: day, html: dayCardHtml(day) });
    });
    var count = $('.app-count', page), input = $('.app-search input', page), timer = 0;
    function report() { if (!mem) return; var n = mem.count(); count.textContent = n === list.length ? '共 ' + n + ' 天的记录' : (n ? '找到 ' + n + ' 天' : '没有找到这一天的记录'); }
    mem = L.timeline.mount(page, {
      title: '回忆', sub: '已经一起记录了 ' + list.length + ' 天 · ' + days.reduce(function (s, d) { return s + d.entries.length; }, 0) + ' 条分享',
      chips: [{ label: '全部' }, { label: '有照片', test: function (d) { return dayPhotos(d).length > 0; } }, { label: '有语音', test: function (d) { return d.entries.some(function (e) { return e.type === 'voice'; }); } }, { label: '补记', test: function (d) { return !!d.backfill; } }],
      rows: rows, match: matchDay, onOpen: openDay, onFilter: report
    });
    var ens = $$('.u271-en', page), dr = rows.filter(function (r) { return r.day; });
    ens.forEach(function (en, i) { wirePhotos(en, dayPhotos(dr[i].day)); });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { mem.search(input.value); report(); }, 120); });
    $('.app-cal', page).addEventListener('click', openCalendar);
    report();
    state.dirtyMem = false;
  }

  /* ---------- 按月回溯（#431） ---------- */
  function openCalendar() {
    var first = days[0];
    var el = openSheet('按月回溯', L.calendar.html() + '<p class="app-note">带小圆点的日子有记录，点一下回到那天</p>');
    L.calendar.mount($('.u431', el), {
      first: new Date(first.y, first.m - 1, 1),
      has: function (d) { return !!byKey[keyOf(d)]; },
      onPick: function (d) {
        var k = keyOf(d);
        closeSheet();
        tabs.select(1);
        setTimeout(function () {
          if (mem) { mem.reset(); $('.app-search input').value = ''; }
          if (!(mem && mem.jump(function (x) { return x.key === k; }))) toast('那一天没有记录');
        }, 60);
      }
    });
  }

  /* ---------- 模拟的 AI 提炼 ---------- */
  function genKeys(day) {
    if (day.ai) return day.ai.concat(day.aiQuote ? [day.aiQuote] : []);
    var pool = day.entries.filter(function (e) { return e.text; }).slice().sort(function (a, b) { return b.text.length - a.text.length; });
    var used = {}, out = [];
    ['them', 'me', 'them'].forEach(function (a) {
      var e = pool.filter(function (x) { return x.a === a && !used[x.id]; })[0];
      if (!e) return;
      used[e.id] = 1; out.push(e.text.replace(/[！!。，]+$/, '').slice(0, 26));
    });
    return out.length ? out : ['这一天还没有可提炼的内容'];
  }

  /* ================= 当日详情 ================= */
  function sealText(day) { return day.sealed.me && day.sealed.them ? '两人都已封存' : day.sealed.me ? '我已封存' : day.sealed.them ? 'TA 已封存' : '还在记录'; }
  function openDay(day) {
    var box = $('#detail');
    state.curDay = day; state.editingKeys = false;
    var cls = function (e) { return 'dt-b' + (e.a === 'me' ? ' is-me' : '') + (e.type === 'voice' ? ' is-voice' : ''); };
    var list = day.entries.map(function (e) {
      if (e.type === 'voice') return '<div class="dt-item"><span class="dt-t">' + e.hm + '</span><div class="' + cls(e) + '"><span class="dt-n">' + who(e) + '</span>🎙 语音 ' + dur(e.dur) + (e.text ? '<small>' + esc(e.text) + '</small>' : '') + '</div></div>';
      var ph = e.photos && e.photos.length ? '<span class="app-ph ' + (e.photos.length === 1 ? 'n1' : 'n2') + ' dt-ph">' + e.photos.map(function (p, i) { return '<button type="button" data-ph="' + i + '" aria-label="查看照片"></button>'; }).join('') + '</span>' : '';
      return '<div class="dt-item"><span class="dt-t">' + e.hm + '</span><div class="' + cls(e) + '"><span class="dt-n">' + who(e) + '</span>' + esc(e.text) + ph +
        (e.loc ? '<small class="app-loc">📍 ' + esc(e.loc) + '</small>' : '') + '</div></div>';
    }).join('');
    var ks = day.keys || genKeys(day);
    var sentences = day.entries.filter(function (e) { return e.text; }).map(function (e) {
      var key = ks.some(function (k) { return k.indexOf(e.text.slice(0, 6)) >= 0; }) ? 1 : 0;
      return { me: e.a === 'me', name: who(e), text: (e.type === 'voice' ? '（语音）' : e.photos && e.photos.length ? '（照片）' : '') + e.text, key: key };
    });
    box.innerHTML = '<div class="detail" role="dialog" aria-modal="true" aria-label="' + md(day) + '"><div class="dt-top">' +
      '<button type="button" class="dt-back" aria-label="返回">' + ICON.back + '</button><div><b>' + full(day) + '</b><small>' + day.entries.length + ' 条分享 · ' + sealText(day) + '</small></div><span class="app-wx">' + day.weather + '</span></div>' +
      '<div class="dt-sc"><div class="dt-sum">' + L.summary.html() + '</div><div class="dt-edit" hidden></div>' +
      '<div class="dt-list-h">这一天的全部分享</div><div class="dt-list">' + (list || '<p class="app-note">这一天还没有内容</p>') + '</div></div></div>';
    $$('.dt-item', box).forEach(function (item, i) { wirePhotos(item, day.entries[i].photos); });
    var card = $('.u235', box), editBox = $('.dt-edit', box);
    function renderEdit() {
      if (!state.curDay.keys) { editBox.hidden = true; editBox.innerHTML = ''; return; }
      editBox.hidden = false;
      if (!state.editingKeys) {
        editBox.innerHTML = '<p class="app-meta">关键记录由 AI 从当天的分享里提炼，你可以随时改。</p><button type="button" class="app-linkbtn">编辑关键记录</button>';
        $('.app-linkbtn', editBox).addEventListener('click', function () { state.editingKeys = true; renderEdit(); $('.app-field input', editBox).focus(); });
        return;
      }
      editBox.innerHTML = state.curDay.keys.map(function (k, i) { return '<label class="app-field"><input data-k="' + i + '" value="' + esc(k) + '" aria-label="第 ' + (i + 1) + ' 条关键记录"></label>'; }).join('') +
        '<div class="app-row"><button type="button" class="app-btn app-add">＋ 添加一条</button><button type="button" class="app-btn is-pri app-done">完成</button></div>';
      $('.app-add', editBox).addEventListener('click', function () {
        var l = document.createElement('label'); l.className = 'app-field';
        l.innerHTML = '<input value="" aria-label="新的关键记录" placeholder="写一条关键记录">';
        editBox.insertBefore(l, $('.app-row', editBox)); $('input', l).focus();
      });
      $('.app-done', editBox).addEventListener('click', function () {
        var vals = $$('.app-field input', editBox).map(function (i) { return i.value.trim(); }).filter(Boolean);
        state.curDay.keys = vals.length ? vals : state.curDay.keys;
        curSum.setPoints(state.curDay.keys); state.editingKeys = false; renderEdit(); markMem();
        toast('关键记录已更新');
      });
    }
    curSum = L.summary.mount(card, {
      title: day.key === TODAY ? '今日关键记录' : '当天关键记录', meta: md(day) + ' · ' + day.entries.length + ' 条分享', sentences: sentences, points: ks, done: !!day.keys,
      onDone: function () { day.keys = genKeys(day); markMem(); renderEdit(); }
    });
    renderEdit();
    var detail = $('.detail', box), back = $('.dt-back', box);
    function close() { closeDetail = null; detail.classList.remove('is-in'); setTimeout(function () { if ($('.detail', box) === detail) box.innerHTML = ''; }, 520); }
    closeDetail = close;
    back.addEventListener('click', close);
    requestAnimationFrame(function () { requestAnimationFrame(function () { detail.classList.add('is-in'); back.focus({ preventScroll: true }); }); });
  }

  /* ================= 我们 ================= */
  var RELATIONS = ['大学室友', '挚友', '搭子', '家人', '情侣', '同事'];
  function chips(name, items, cur, colorKey) {
    return '<div class="us-chips">' + items.map(function (it, i) {
      var on = colorKey ? i === cur : it === cur;
      return '<button type="button" class="us-chip' + (on ? ' is-on' : '') + '" data-name="' + name + '" data-v="' + i + '" aria-pressed="' + on + '">' + (colorKey ? '<i class="app-dot" style="--c:var(--' + colorKey + ')"></i>' : '') + esc(colorKey ? it[0] : it) + '</button>';
    }).join('') + '</div>';
  }
  function renderUs() {
    var page = $('#page-us'), first = days[0];
    page.innerHTML = '<div class="us-wrap"><div class="us-hd"><h1>我们</h1><p>两个人的空间，只有你们能看到</p></div>' +
      '<div class="us-pair"><div class="us-avs"><span class="us-av l">' + esc(D.me.name.charAt(0)) + '</span><span class="us-av r">' + esc(D.them.name.charAt(0)) + '</span></div>' +
      '<div><b>' + esc(D.me.name) + ' · ' + esc(D.them.name) + '</b><small class="us-rel">' + esc(D.relation) + '</small><small>' + full(first).split(' · ')[0] + ' 开始 · 已记录 ' + days.length + ' 天</small></div></div>' +
      '<p class="us-sec">关系</p><div class="us-box">' + chips('rel', RELATIONS, D.relation) + '</div>' +
      '<p class="us-sec">专属色</p><div class="us-box"><b>' + esc(D.me.name) + '（我）</b>' + chips('cme', COLORS.me, state.colors.me, 'me') + '</div>' +
      '<div class="us-box"><b>' + esc(D.them.name) + '（TA）</b>' + chips('cthem', COLORS.them, state.colors.them, 'them') + '</div>' +
      '<p class="us-sec">外观</p><div class="us-row">' + ICON.moon + '深色模式<span class="us-slot"></span></div>' +
      '<p class="us-sec">邀请与数据</p>' +
      '<button type="button" class="us-row app-invite">' + ICON.link + '邀请码<small>' + esc(D.invite.code) + '</small></button>' +
      '<div class="us-row">' + ICON.cloud + '云端保存<small>微信云开发 · 已同步</small></div>' +
      '<button type="button" class="us-row" aria-disabled="true">' + ICON.info + '导出备份<small>第二版</small></button>' +
      '<div class="us-row">' + ICON.users + '解绑<small>原型里暂不支持</small></div>' +
      '<p class="app-note">两人日记 · 设计稿 v0.1 · 界面元素来自 Lucian UX/UI</p></div>';
    var slot = $('.us-slot', page);
    slot.innerHTML = L.themeToggle.html();
    L.themeToggle.mount($('.app-tg', slot), { isDark: isDark, setDark: function (v) { setTheme(v ? 'dark' : 'light'); } });
    $$('.us-chip', page).forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-name'), v = +b.getAttribute('data-v');
        $$('[data-name="' + name + '"] .us-chip', page).forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
        if (name === 'rel') { D.relation = RELATIONS[v]; $('.us-rel', page).textContent = D.relation; toast('关系已改为「' + D.relation + '」'); }
        else { state.colors[name === 'cme' ? 'me' : 'them'] = v; applyColors(); toast('专属色已更新'); }
      });
    });
    $('.app-invite', page).addEventListener('click', function () {
      var el = openSheet('邀请 TA 加入', L.qr.html(), this);
      L.qr.mount($('.u478', el), { url: D.invite.url, label: '邀请码 ' + D.invite.code });
    });
  }

  /* ================= 首次进入：绑定引导（#042 + #478） ================= */
  function colorChips(name, arr) {
    return '<div class="u042-chips" data-name="' + name + '" role="radiogroup">' + arr.map(function (c, i) {
      return '<span tabindex="0" role="radio" aria-checked="' + (i === 0) + '" data-v="' + i + '" class="' + (i === 0 ? 'on' : '') + '"><i class="app-dot" style="--c:' + c[1] + '"></i>' + c[0] + '</span>';
    }).join('') + '</div>';
  }
  function openOnboarding() {
    var box = $('#onboarding');
    var steps = [
      { label: '我是谁', html: '<h4>先介绍一下自己</h4><p>这是 TA 看到的名字</p><div class="u042-fld"><span class="u042-av" style="--c:linear-gradient(135deg,var(--me),var(--me-soft))"></span><input value="' + esc(D.me.name) + '" aria-label="昵称"><small>昵称</small></div><p class="u042-sub">选一个专属色</p>' + colorChips('ocme', COLORS.me) },
      { label: '邀请 TA', html: '<h4>邀请 TA 加入</h4><p>TA 扫码或输入邀请码，进来后你们就绑定了</p>' + L.qr.html() + '<div class="u042-fld" style="margin-top:10px"><input placeholder="或者，输入 TA 的邀请码" aria-label="邀请码"><small>加入</small></div>' },
      { label: '关系', html: '<h4>你们是什么关系？</h4><p>之后可以随时改</p><div class="u042-chips" data-name="orel" role="radiogroup">' + RELATIONS.map(function (r, i) { return '<span tabindex="0" role="radio" aria-checked="' + (i === 0) + '" data-v="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + r + '</span>'; }).join('') + '</div><p class="u042-sub">TA 的专属色</p>' + colorChips('octhem', COLORS.them) },
      { label: '开始', html: '<div class="u042-done"><span class="u042-big"><svg viewBox="0 0 34 34"><path d="M9 17.5l5.5 5.5L25.5 12"/></svg></span><h4>都准备好了</h4><p>从今天开始，每天留下一句</p></div>' }
    ];
    box.innerHTML = '<div class="ob">' + L.wizard.html(steps) + '</div>';
    var ob = $('.ob', box);
    L.qr.mount($('.u478', box), { url: D.invite.url, label: '邀请码 ' + D.invite.code });
    L.wizard.mount($('.u042', box), {
      last: '开始记录',
      onChip: function (name, v, on) {
        if (!on) return;
        if (name === 'ocme') state.colors.me = +v; if (name === 'octhem') state.colors.them = +v;
        if (name === 'orel') D.relation = RELATIONS[+v];
        applyColors();
      },
      onFinish: function () { closeOnboarding(); toast('都准备好了，写下今天的第一条吧'); cmp.input.focus({ preventScroll: true }); }
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { ob.classList.add('is-in'); }); });
  }
  function closeOnboarding() { var ob = $('.ob', $('#onboarding')); if (!ob) return; ob.classList.remove('is-in'); setTimeout(function () { ob.remove(); }, 380); }

  /* ================= 设计稿导航（只在电脑上显示） ================= */
  var SCREENS = [
    { id: 'today', t: '今日', d: '当天的分享流、输入区、封存状态', go: function () { tabs.select(0); } },
    { id: 'empty', t: '今日 · 空状态', d: '清空今天，看第一次进入的样子', go: function () { var d = todayDay(); d.entries = []; d.sealed = { me: false, them: false }; d.keys = null; delete d.ai; updateSeal(); renderStream(); markMem(); tabs.select(0); } },
    { id: 'mem', t: '回忆 · 时间轴', d: '按月的日卡、筛选、搜索', go: function () { tabs.select(1); } },
    { id: 'cal', t: '回忆 · 按月回溯', d: '用日历跳到某一天', go: function () { tabs.select(1); setTimeout(openCalendar, 260); } },
    { id: 'day', t: '当日详情 · 关键记录', d: 'AI 提炼的结果和这一天的全部内容', go: function () { var past = days.filter(function (d) { return d.key !== TODAY && d.keys; }); openDay(past[past.length - 1]); } },
    { id: 'gen', t: '当日详情 · 生成关键记录', d: '按「生成关键记录」看提炼动画', go: function () { var d = todayDay(); d.keys = null; openDay(d); } },
    { id: 'seal', t: '封存今天', d: '点一下锁封存，再点解除', go: function () { tabs.select(0); setTimeout(function () { openSeal($('.app-seal')); }, 300); } },
    { id: 'mood', t: '心情', d: '拖动滑块，脸会跟着变', go: function () { tabs.select(0); setTimeout(openMood, 300); } },
    { id: 'us', t: '我们', d: '关系、专属色、深色模式、数据', go: function () { tabs.select(2); } },
    { id: 'ob', t: '首次进入 · 绑定邀请', d: '四步引导和邀请二维码', go: openOnboarding }
  ];
  function markDock(id) { $$('#dock [data-s]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-s') === id); }); }
  function renderDock() {
    var dock = $('#dock');
    dock.innerHTML = '<h1>两人日记 · 设计稿</h1><span class="ver">v0.1 · 第一版范围</span><ol class="dock-list">' +
      SCREENS.map(function (s, i) { return '<li><button type="button" data-s="' + s.id + '"><i>' + (i + 1) + '</i><span>' + s.t + '<small>' + s.d + '</small></span></button></li>'; }).join('') + '</ol>' +
      '<div class="dock-theme">外观<span class="dock-seg">' + [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(function (o) { return '<button type="button" data-theme-opt="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span></div>' +
      '<p class="dock-note"><b>手机里可以真实操作：</b>发文字、选照片、按住右下角说话、左滑自己的内容来编辑、点照片看大图、点顶部的锁封存今天、在「回忆」里筛选和搜索。右上角切换外观，看深浅两套主题。</p>';
    $$('#dock [data-s]').forEach(function (b, i) { b.addEventListener('click', function () { SCREENS[i].go(); markDock(SCREENS[i].id); }); });
    $$('[data-theme-opt]').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.getAttribute('data-theme-opt')); }); });
  }

  /* ---------- 全局按键 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (sheetEl) { e.preventDefault(); closeSheet(); return; }
    if ($('.ob', $('#onboarding'))) { closeOnboarding(); return; }
    if (closeDetail && !lb.isOpen()) { e.preventDefault(); closeDetail(); }
  });

  /* ---------- 启动 ---------- */
  applyColors();
  initToday();
  $('#page-memories').innerHTML = '';
  renderUs();
  var tabBox = $('#tabbar');
  tabBox.innerHTML = L.tabbar.html([{ icon: 'sun', label: '今日' }, { icon: 'clock', label: '回忆' }, { icon: 'pair', label: '我们' }]);
  tabs = L.tabbar.mount($('.u041', tabBox), showPage);
  renderDock();
  setTheme(mode(), true);
  markDock('today');
})();
