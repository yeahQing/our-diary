/* 页面级的界面状态：当前打开的弹层、当日详情 */
import { reactive } from 'vue'

export const UI = reactive({
  sheet: null,       // null | 'seal' | 'mood' | 'calendar' | 'clear' | 'profile' | 'partner' | 'account' | 'pair' | 'backup'
  day: null,         // 当日详情正在看的那一天
  dayOpen: false
})

/* 打开某一天的详情 */
export function openDay(key) {
  UI.day = key
  UI.dayOpen = true
}
export function closeDay() {
  UI.dayOpen = false
  setTimeout(function () { if (!UI.dayOpen) UI.day = null }, 520)
}
/* 回忆页要跳到某一天时，通知回忆页 */
export const JUMP = reactive({ key: '', n: 0 })
export function jumpTo(key) {
  JUMP.key = key
  JUMP.n++
}
