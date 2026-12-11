/* 电脑上用鼠标试用网页版时，把鼠标的按下、移动、松开转成和手指触摸一样的回调。
   只在网页版里生效；App 上手指触摸走各组件自己的 touch 事件。 */
export function withMouse(el, h) {
  // #ifdef H5
  const node = el && (el.$el || el)
  if (!node || !node.addEventListener) return
  const pt = function (e) { return { x: e.clientX, y: e.clientY } }
  node.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return
    if (h.filter && h.filter(e.target)) return
    h.down(pt(e))
    const mv = function (ev) { h.move(pt(ev)) }
    const up = function (ev) {
      window.removeEventListener('mousemove', mv)
      window.removeEventListener('mouseup', up)
      h.up(pt(ev))
    }
    window.addEventListener('mousemove', mv)
    window.addEventListener('mouseup', up)
    e.preventDefault()
  })
  // #endif
}

/* 组件挂载后，给某个 ref 指向的元素接上鼠标事件 */
export function bindMouse(vm, refName, h) {
  // #ifdef H5
  vm.$nextTick(function () {
    const r = vm.$refs[refName]
    withMouse(r, h)
  })
  // #endif
}
