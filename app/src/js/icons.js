/* 界面里用到的矢量图标和插画。
   uni-app 的安卓页面不能直接在模板里写 <svg>（它的页面运行时创建元素时不处理矢量命名空间），
   所以这里统一用字符串保存，再通过 v-html 放进页面；样式仍然按元素自带的 css 生效。 */

/* ---------- 页面自带的图标（不属于 Lucian 元素） ---------- */
export const ICON = {
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10.5h16"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1"/></svg>',
  cloud: '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M7 16.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 7.6 4.5 4.5 0 0 0 7 16.5z"/></svg>',
  users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 20c.7-3.6 3.2-5.5 6.2-5.5s5.5 1.9 6.2 5.5"/><circle cx="17" cy="9.6" r="2.7"/><path d="M16.6 14.6c2.5.4 4.2 2.1 4.7 5.4"/></svg>',
  moon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3z"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.2"/></svg>',
  swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 8.5h14M15 5l3.5 3.5L15 12M19.5 15.5h-14M9 12l-3.5 3.5L9 19"/></svg>',
  qr: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><path d="M13.5 13.5h3v3M20 13.5v.2M13.5 20h.2M17 20h3v-3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9.5 7V4.8h5V7M7 7l1 12.2h8L17 7M10.2 10.5v5.5M13.8 10.5v5.5"/></svg>',
  x: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9"/></svg>'
}

/* ---------- 底部导航的三个图标（Lucian #041 的图标位，内容换成这个 App 的） ---------- */
export const TAB_ICON = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  pair: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.6"/><path d="M2.8 20c.7-3.8 3.2-5.8 6.2-5.8s5.5 2 6.2 5.8"/><circle cx="17" cy="9.6" r="2.8"/><path d="M16.6 14.6c2.5.4 4.2 2.1 4.7 5.4"/></svg>'
}

/* Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078 */
export const ARROW = '<svg viewBox="0 0 14 14"><path d="M5.5 3.5L2 7l3.5 3.5M2 7h6.5a3.5 3.5 0 0 1 3.5 3.5"/></svg>'
export const X12 = '<svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3L3 9"/></svg>'
export const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
export const MIC = '<svg class="mic" viewBox="0 0 20 20" aria-hidden="true"><rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M5 10a5 5 0 0 0 10 0M10 15v2.5"/></svg>'
export const SEND = '<svg class="s" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10L16.5 3.5 12 16.5 9.5 11z"/></svg>'

/* Lucian UX/UI Prompt #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#333 */
export const TRASH = '<svg viewBox="0 0 28 30"><path class="bd" d="M6 11h16l-1.3 14.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8z"/><path d="M11.5 15v8M16.5 15v8"/><g class="lid"><path d="M3.5 8h21M10.5 8V5.8a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8"/></g></svg>'

/* Lucian UX/UI Prompt #350 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#350 */
export const LOCK = '<svg viewBox="0 0 96 112" aria-hidden="true"><path class="u350-sh" d="M28 70 V40 a20 20 0 0 1 40 0 V60"/><g class="u350-bd"><rect x="12" y="52" width="72" height="56" rx="16"/><g class="u350-kh"><circle cx="48" cy="76" r="7"/><rect x="45" y="78" width="6" height="13" rx="3"/></g></g></svg>'

/* Lucian UX/UI Prompt #235 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#235 */
export const SPARK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1l1.2 3.3L10.5 5.5 7.2 6.7 6 10 4.8 6.7 1.5 5.5l3.3-1.2z" fill="currentColor"/></svg>'

/* Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061 */
export const X24 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'

/* Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435 */
export const T_OK = '<svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg>'
export const T_BK = '<svg viewBox="0 0 24 24"><path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5h9a5.5 5.5 0 0 1 0 11H11"/></svg>'

/* Lucian UX/UI Prompt #440 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#440 */
export const EMPTY_IL = '<svg class="u440-il" viewBox="0 0 160 120">' +
  '<ellipse class="sh" cx="80" cy="116" rx="50" ry="5"/>' +
  '<path class="sp" d="M138 22l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z"/>' +
  '<path class="sp" d="M20 40l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z"/>' +
  '<path class="sp" d="M128 70l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>' +
  '<g class="fol"><path class="bk" d="M28 34a8 8 0 0 1 8-8h22a6 6 0 0 1 4.6 2.2l4.6 5.8H124a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z"/>' +
  '<g class="doc"><rect class="p" x="50" y="24" width="60" height="58" rx="6"/><rect class="hd" x="57" y="31" width="20" height="5" rx="2.5"/><rect class="ln" x="57" y="42" width="44" height="3.5" rx="1.75"/><rect class="ln" x="57" y="50" width="36" height="3.5" rx="1.75"/></g>' +
  '<path class="fr" d="M22 56a8 8 0 0 1 8-8h100a8 8 0 0 1 8 8.6l-4.4 44a8 8 0 0 1-8 7.4H34.4a8 8 0 0 1-8-7.4z"/>' +
  '<path class="fh" d="M30 48h100a8 8 0 0 1 8 8.6l-.3 3H22.1l-.1-3.6A8 8 0 0 1 30 48z"/></g></svg>'
export const BURST = '<i style="--a:-60deg;--c:var(--ux-warn)"></i><i style="--a:-25deg;--c:var(--ux-mint)"></i><i style="--a:10deg;--c:var(--ux-accent-2)"></i><i style="--a:45deg;--c:var(--ux-warn)"></i><i style="--a:-95deg;--c:var(--ux-accent)"></i><i style="--a:80deg;--c:var(--ux-mint)"></i>'

/* Lucian UX/UI Prompt #431 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#431 */
export const CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>'
export const CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>'

/* Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219 */
export const SUN = '<svg class="u219-sun" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor"/><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/></g></svg>'
export const MOON = '<svg class="u219-moon" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3z" fill="currentColor"/></svg>'

/* Lucian UX/UI Prompt #355 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#355 */
export const CLOUD = '<svg viewBox="0 0 24 20" aria-hidden="true"><path class="u355-cl" d="M7 16.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 7.6 4.5 4.5 0 0 0 7 16.5z"/><circle class="u355-d" cx="9" cy="12" r="1.2"/><circle class="u355-d" cx="12.5" cy="12" r="1.2"/><circle class="u355-d" cx="16" cy="12" r="1.2"/><path class="u355-ok" d="M9.3 12l2.2 2.1 4-4.2"/><path class="u355-sl" d="M4 2l17 17"/><path class="u355-sy" d="M15.5 10.5a3.4 3.4 0 1 1-1-2.4M15.5 6.8v1.8h-1.8"/></svg>'

/* Lucian UX/UI Prompt #042 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#042 */
export const CHECK16 = '<svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.4"/></svg>'
export const CHECK34 = '<svg viewBox="0 0 34 34"><path d="M9 17.5l5.5 5.5L25.5 12"/></svg>'

/* Lucian UX/UI Prompt #380 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#380 */
export const FACE = '<svg class="u380-face" viewBox="0 0 132 132" aria-hidden="true">' +
  '<circle class="hd" cx="66" cy="66" r="62"/>' +
  '<ellipse class="ck" cx="34" cy="82" rx="11" ry="7"/><ellipse class="ck" cx="98" cy="82" rx="11" ry="7"/>' +
  '<path class="ft br l"/><path class="ft br r"/>' +
  '<ellipse class="ey l" cx="46" cy="60" rx="6" ry="8"/><ellipse class="ey r" cx="86" cy="60" rx="6" ry="8"/>' +
  '<path class="ft ea" d="M37 63 Q46 52 55 63 M77 63 Q86 52 95 63"/>' +
  '<path class="ft mo"/>' +
  '<defs><clipPath class="mc"><path class="mp"/></clipPath></defs>' +
  '<ellipse class="tg" cx="66" rx="11" ry="7"/>' +
  '</svg>'

/* ---------- 演示记录里的「照片」：用渐变画的风景（画法沿用 Lucian #061） ---------- */
/* Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061 */
let artN = 0
export function art(p) {
  const g = 'ga' + (++artN) + Math.random().toString(36).slice(2, 5), c = p.g || p.c
  return '<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".6" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>' +
    '<rect width="300" height="400" fill="url(#' + g + ')"/><circle cx="' + (p.m === 1 ? 80 : 210) + '" cy="150" r="46" fill="#fff" opacity=".55"/>' +
    '<path d="M0 270 C 70 220 130 250 190 230 S 270 210 300 240 V400 H0Z" fill="' + c[2] + '" opacity=".55"/>' +
    '<path d="M0 310 C 80 280 150 320 220 300 S 290 290 300 300 V400 H0Z" fill="' + c[2] + '" opacity=".85"/></svg>'
}
