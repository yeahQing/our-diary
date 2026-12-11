/* 两人日记 · 通用小函数 */

export const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export const WEEK_CHAR = '日一二三四五六'

export function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

/* 日期 → 'YYYY-MM-DD' */
export function keyOf(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

/* 'YYYY-MM-DD' → 当天零点的 Date（按本地时区） */
export function dateOf(key) {
  const p = String(key).split('-')
  return new Date(+p[0], +p[1] - 1, +p[2])
}

export function shift(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - n)
  return x
}

/* 'YYYY-MM-DD' → 'YYYY-MM'（记录按月分片存储） */
export function monthOf(key) {
  return String(key).slice(0, 7)
}

/* 把时间戳换成 'HH:MM' */
export function clock(ms) {
  const d = ms instanceof Date ? ms : new Date(ms == null ? Date.now() : ms)
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}

/* 秒数 → 'M:SS' */
export function dur(s) {
  s = Math.round(s)
  return Math.floor(s / 60) + ':' + pad(s % 60)
}

/* 生成一条记录、一张照片在两台手机之间也不会重复的编号 */
export function rid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function debounce(fn, ms) {
  let t = 0
  return function () {
    const args = arguments, self = this
    clearTimeout(t)
    t = setTimeout(function () { fn.apply(self, args) }, ms)
  }
}

/* 某个月的日历格：前补空位，共 42 格 */
export function calCells(y, m) {
  const off = new Date(y, m - 1, 1).getDay()
  const n = new Date(y, m, 0).getDate()
  const out = []
  for (let i = 0; i < 42; i++) {
    const day = i - off + 1
    out.push(day < 1 || day > n ? null : day)
  }
  return out
}
