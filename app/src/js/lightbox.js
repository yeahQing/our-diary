/* 照片大图的打开请求：页面里任何位置的照片都可以调 openLB，大图组件（放在页面根上）会收到 */
import { reactive } from 'vue'

export const LB = reactive({ req: null, seq: 0, away: '' })   // away：正在看的那张缩略图的 id，先把它藏起来

/* photos：这一组照片；index：点的是第几张；thumbId：被点的缩略图在页面里的 id，大图从它的位置放大 */
export function openLB(photos, index, thumbId) {
  LB.req = { photos: photos, index: index, thumbId: thumbId }
  LB.seq++
}
export function closeLB() {
  LB.req = null
  LB.seq++
}
