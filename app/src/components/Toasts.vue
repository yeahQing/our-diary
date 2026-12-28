<!-- Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435 -->
<!-- 轻提示：从底部弹出，最多叠三条；按住这一叠会展开；左右滑动可以删掉；可以带「撤销」。
     原元素靠鼠标悬停展开，手机上没有悬停，这里改成手指按住时展开。
     原元素用网页动画接口做弹出和消失的动画，这里改成样式过渡（时长、曲线照搬）。 -->
<template>
  <view class="toasts" @touchstart="regionDown" @touchend="regionUp" @touchcancel="regionUp">
    <view class="ux u435">
      <view class="u435-rg" :style="{ height: rgH + 'px' }">
        <view
          v-for="t in S.toasts"
          :key="t.id"
          class="u435-t"
          :class="clsOf(t)"
          :style="styleOf(t)"
          @touchstart="tDown(t, $event)"
          @touchmove="tMove(t, $event)"
          @touchend="tUp(t, $event)"
          @touchcancel="tUp(t, $event)"
        >
          <view class="u435-ic" aria-hidden="true">
            <AppIcon class="ok" name="t_ok" color="mint" />
            <AppIcon class="bk" name="t_bk" color="ink" />
          </view>
          <view class="u435-tx">
            <text class="u435-b" :aria-hidden="t.undoing ? 'true' : 'false'">{{ t.text }}</text>
            <text class="u435-b" aria-hidden="true">{{ t.undone }}</text>
          </view>
          <view v-if="t.hasUndo && !t.undoing" class="u435-un" @tap.stop="undo(t)">{{ t.undo }}</view>
          <AppIcon class="u435-x" name="x24" color="ink" @tap.stop="dismiss(t, 0)" />
          <view class="u435-pb" aria-hidden="true">
            <view class="u435-pbi" :key="t.bar" :style="{ animationDuration: t.dur + 'ms' }"></view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { S, liveToasts, dismiss, undoToast } from '../js/store.js'
import { T_OK, T_BK, X24 } from '../js/icons.js'

const H = 38, GAP = 6, MAX = 3

export default {
  name: 'Toasts',
  components: { AppIcon },
  data() {
    return { S, T_OK, T_BK, X24, open: false }
  },
  computed: {
    live() { return liveToasts() },
    rgH() {
      const n = this.live.length
      return this.open && n > 1 ? n * H + (n - 1) * GAP : H + 20
    }
  },
  watch: {
    'S.toasts.length'() {
      // 新提示先按「从下面冒出来」之前的样子渲染一帧，再过渡到最终位置
      this.S.toasts.forEach((t) => {
        if (t.pre) setTimeout(() => { t.pre = false }, 60)
      })
    }
  },
  methods: {
    dismiss,
    /* 每条提示的位置：最新的在最上面（完全露出），其余的依次往上叠 */
    layout(t) {
      const live = this.live, n = live.length, k = live.indexOf(t)
      if (k < 0) return null
      const i = n - 1 - k
      const st = {
        '--y': (this.open ? -i * (H + GAP) : -i * 11) + 'px',
        '--s': (this.open ? 1 : 1 - i * 0.055).toFixed(3),
        '--o': i < MAX ? 1 : 0,
        '--x': (t.x || 0).toFixed(1) + 'px',
        zIndex: 20 - i
      }
      t.st = st
      return st
    },
    styleOf(t) {
      const st = this.layout(t) || t.st
      if (!st) return {}
      const o = {}
      for (const k in st) o[k] = st[k]
      if (t.pre) { o['--y'] = '-60px'; o['--s'] = '.9'; o['--o'] = 0 }
      else if (t.out === 'fade') {
        o['--y'] = 'calc(' + st['--y'] + ' - 14px)'
        o['--s'] = (parseFloat(st['--s']) * 0.94).toFixed(3)
        o['--o'] = 0
      } else if (t.out === 'swipe') {
        o['--x'] = t.dir * 380 + 'px'
        o['--o'] = 0
        o['--rot'] = t.dir * 6 + 'deg'
      }
      if (t.drag) o['--o'] = t.op
      return o
    },
    clsOf(t) {
      return {
        'is-in': !t.pre && !t.gone,
        'is-no': t.pre,
        'is-drag': !!t.drag,
        'is-back': !this.open && this.live.length - 1 - this.live.indexOf(t) > 0,
        'is-undo': t.undoing,
        'is-out': t.gone,
        'is-out-fade': t.out === 'fade',
        'is-out-swipe': t.out === 'swipe'
      }
    },
    regionDown() {
      clearTimeout(this.rt)
      this.open = true
    },
    regionUp() {
      clearTimeout(this.rt)
      this.rt = setTimeout(() => { this.open = false }, 600)
    },
    tDown(t, e) {
      if (t.gone || !e.touches || !e.touches.length) return
      const tg = e.target
      // 点在按钮上时不当作滑动
      this.skip = !!(tg && tg.className && String(tg.className).indexOf('u435-un') >= 0)
      if (this.skip) return
      t.drag = true
      t.x = 0
      t.v = 0
      this.x0 = e.touches[0].clientX
      this.last = [[this.x0, e.timeStamp || Date.now()]]
    },
    tMove(t, e) {
      if (!t.drag || !e.touches || !e.touches.length) return
      const x = e.touches[0].clientX
      t.x = x - this.x0
      this.last.push([x, e.timeStamp || Date.now()])
      if (this.last.length > 5) this.last.shift()
      t.op = Math.max(0.35, 1 - Math.abs(t.x) / 320)
    },
    tUp(t, e) {
      if (!t.drag) return
      t.drag = false
      t.op = 1
      const a = this.last[0], b = this.last[this.last.length - 1]
      t.v = b && a && b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0
      if (Math.abs(t.x) > 80 || Math.abs(t.v) > 0.6) {
        dismiss(t, (Math.abs(t.v) > 0.6 ? t.v : t.x) > 0 ? 1 : -1)
        return
      }
      t.x = 0
    },
    undo(t) {
      undoToast(t)
    }
  }
}
</script>
