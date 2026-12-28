/* 外观：浅色 / 深色 / 跟随系统，以及两个人的专属色
   uni-app 的页面逻辑层拿不到网页的 document，所以不能像设计稿那样在 <html> 上切属性、
   用媒体查询变色。这里改成由逻辑层算出「现在是不是深色」，再写到页面根节点的 data-theme 上。 */
import { reactive } from 'vue'

export const theme = reactive({
  mode: 'auto',   // 'auto' | 'light' | 'dark'
  dark: false,    // 当前实际显示的是不是深色
})

/* 专属色：[名称, 浅色主题下, 深色主题下]。
   所有人都从同一个 16 色板里选，云端只同步序号——两个人看到的对方颜色和自己选的完全一致。
   自己挑的时候亮出全部 16 色；前 4 个是老版本就有的，顺序和颜色都不能动（老数据按下标取色）。 */
export const COLORS = {
  me: [
    ['陶土', '#B8523F', '#F2A58A'], ['柿子', '#C26A22', '#F5B56A'], ['莓果', '#B03F72', '#F49AC0'], ['黛蓝', '#4E5F9C', '#A9B6F2'],
    ['焦糖', '#8A613A', '#D6B98A'], ['樱粉', '#CE6E93', '#F6BFD3'], ['蜜金', '#B98A2F', '#EAC874'], ['酒红', '#8C3A4A', '#D492A5']
  ],
  them: [
    ['鼠尾草', '#4F8F79', '#8FD0B8'], ['海雾', '#3A78AD', '#8FC2F2'], ['紫藤', '#7359AA', '#C3B0F0'], ['芥末', '#9C7A1F', '#E6C56A'],
    ['青瓷', '#3E8A8C', '#93D6D2'], ['雾蓝', '#5C7A99', '#A9C2D6'], ['苔石', '#6B7D6B', '#B3C4B3'], ['桑葚', '#7A3B62', '#CE9ABB']
  ]
}
/* 统一色板：同步和渲染对方颜色都用它，序号即全局下标（me 0-7、them 8-15） */
export const ALL_COLORS = COLORS.me.concat(COLORS.them)
export const MY_COLORS = COLORS.me.map(function (c) { return c[0] })
export const THEIR_COLORS = COLORS.them.map(function (c) { return c[0] })
export const RELATIONS = ['大学室友', '挚友', '搭子', '家人', '情侣', '同事']

const KEY = 'diary.theme'

/* 系统此刻是不是深色 */
export function sysDark() {
  // #ifdef APP-PLUS
  try {
    const t = (uni.getSystemInfoSync() || {}).osTheme
    return t === 'dark'
  } catch (e) {
    return false
  }
  // #endif
  // #ifdef H5
  try {
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
  } catch (e) {
    return false
  }
  // #endif
  return false
}

/* 当前配色（浅色用第 1 个，深色用第 2 个）。传入 dark 可以按指定的外观取色 */
export function pal(list, i, dark) {
  const c = list[i] || list[0]
  const d = dark === undefined ? theme.dark : dark
  return d ? c[2] : c[1]
}

/* 把「是否深色」和 data-theme 对上 */
export function syncDark() {
  const dark = theme.mode === 'dark' || (theme.mode === 'auto' && sysDark())
  if (theme.dark !== dark) theme.dark = dark
}

export function setMode(m, persist) {
  theme.mode = m
  syncDark()
  if (persist !== false) {
    try { uni.setStorageSync(KEY, m) } catch (e) { }
  }
}

export function initTheme() {
  let saved = 'auto'
  try {
    const v = uni.getStorageSync(KEY)
    if (v === 'light' || v === 'dark' || v === 'auto') saved = v
  } catch (e) { }
  setMode(saved, false)

  // #ifdef APP-PLUS
  try {
    if (uni.onThemeChange) uni.onThemeChange(function () { syncDark() })
  } catch (e) { }
  // #endif
  // #ifdef H5
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = function () { syncDark() }
    if (mq.addEventListener) mq.addEventListener('change', on)
    else if (mq.addListener) mq.addListener(on)
  } catch (e) { }
  // #endif
}
