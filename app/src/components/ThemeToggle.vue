<!-- Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219 -->
<!-- 深色模式切换：按下按钮，深色画面从按钮位置以圆形铺开，图标同时从太阳转成月亮。
     原元素用「浅色页 + 深色页两层叠放」来做这个效果；这里的页面是实时内容，没法复制成两层，
     所以改用浏览器的视图过渡（View Transitions）来叠这两层。圆的展开时长、曲线、图标的旋转都沿用原值，
     写在 app.css 的 ::view-transition 规则里。不支持视图过渡的浏览器直接切换。
     uni-app 的页面逻辑层拿不到 document，视图过渡要在页面视图层里发起（renderjs），
     逻辑层只负责记下当前的选择；视图层没有回应时（比如不支持），逻辑层自己直接切换。 -->
<template>
  <view class="app-tg" :class="{ 'u219-dk': dark }" :style="tgStyle">
    <view
      class="u219-tg"
      :aria-label="dark ? '切换到浅色模式' : '切换到深色模式'"
      :aria-pressed="dark ? 'true' : 'false'"
      v-html="SUN + MOON"
      :vt="req"
      :change:vt="vt.onReq"
      @tap="onTap"
    ></view>
  </view>
</template>

<script>
import { SUN, MOON } from '../js/icons.js'
import { theme, setMode } from '../js/theme.js'
import { personStyle } from '../js/store.js'

export default {
  name: 'ThemeToggle',
  props: {
    dark: Boolean
  },
  data() {
    return {
      SUN, MOON,
      req: null,
      seq: 0,
      tgStyle: { '--fg': 'var(--ux-ink)', '--card': 'var(--ux-surface-2)', '--ln': 'var(--ux-line)', '--ac': 'var(--ux-accent)' }
    }
  },
  methods: {
    onTap() {
      const to = !this.dark
      this.seq++
      this.pending = true
      // 把切换后页面根节点要变的专属色一起交给视图层，让它在圆形展开的那一帧就换好
      this.req = { n: this.seq, to, st: personStyle(to) }
      const self = this
      setTimeout(function () {
        if (self.pending) { self.pending = false; setMode(to ? 'dark' : 'light') }
      }, 450)
    },
    /* 视图层已经发起了视图过渡 */
    vtDone() {
      if (!this.pending) return
      this.pending = false
      setMode(this.req && this.req.to ? 'dark' : 'light')
    }
  }
}
</script>

<script module="vt" lang="renderjs">
export default {
  data() {
    return { n: 0 }
  },
  methods: {
    onReq(nv) {
      if (!nv || nv.n === this.n) return
      this.n = nv.n
      const done = () => { this.$ownerInstance.callMethod('vtDone') }
      const el = this.$el
      const root = el && el.closest ? el.closest('.app') : null
      let rm = false
      try { rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { }
      if (!root || !document.startViewTransition || rm) { done(); return }

      const r = el.getBoundingClientRect()
      const x = r.left + r.width / 2, y = r.top + r.height / 2
      const doc = document.documentElement
      // 圆心是按钮中心，半径要够到最远的那个角
      doc.style.setProperty('--vt-x', x.toFixed(0) + 'px')
      doc.style.setProperty('--vt-y', y.toFixed(0) + 'px')
      doc.style.setProperty('--vt-r', Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 'px')
      doc.setAttribute('data-vt-dir', nv.to ? 'dark' : 'light')

      const st = nv.st || {}
      document.startViewTransition(function () {
        root.setAttribute('data-theme', nv.to ? 'dark' : 'light')
        for (const k in st) root.style.setProperty(k, st[k])
        // 开关自己的太阳 / 月亮靠 u219-dk 这个类切换（见 app.css）
        el.classList.toggle('u219-dk', !!nv.to)
      })
      done()
    }
  }
}
</script>
