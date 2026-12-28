<!-- Lucian UX/UI Prompt #380 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#380 -->
<!-- 心情滑块：拖动时脸连续变化，最左皱眉、中间平嘴、最右咧嘴笑到眼睛弯成月牙还带腮红，背景跟着变色，
     文字标签滚到对应档位；按下按钮，脸点一下头，一行字顶替标签浮出来。
     原元素是「这单还满意吗」的满意度打分，这里换成「今天心情怎么样」，档位文字由页面传入。
     表情是一张会逐帧变形的矢量图，输入条是浏览器原生的滑条；uni-app 的页面逻辑层改不了它们，
     所以这一块放在页面视图层里绘制（renderjs），逻辑和原元素一致，只负责把选中的档位告诉页面。 -->
<template>
  <view id="u380" class="ux u380" :class="{ 'is-sent': sent }" :cfg="cfg" :change:cfg="mood.onCfg">
    <text class="u380-q">{{ title }}</text>
    <!-- #ifndef MP-WEIXIN -->
    <view class="u380-facewrap"></view>
    <view class="u380-lb" aria-hidden="true"></view>
    <!-- #endif -->
    <!-- #ifdef MP-WEIXIN -->
    <view class="u380-facewrap"><text class="u380-emoji">{{ emoji }}</text></view>
    <slider class="u380-slider" :value="value" :min="0" :max="100" :step="1" :block-size="24" activeColor="#69DB7C" backgroundColor="rgba(0,0,0,0.18)" @changing="onSlide" @change="onSlide" />
    <!-- #endif -->
    <text class="u380-ty" role="status">{{ thanks }}</text>
    <!-- #ifndef MP-WEIXIN -->
    <view class="u380-sl"></view>
    <!-- #endif -->
    <view class="u380-send" @tap="send">{{ sendText }}</view>
  </view>
</template>

<script>
import { S, setMood, peek } from '../js/store.js'
import { MOODS, MOOD_EMOJI } from '../js/moods.js'
import { UI } from '../js/ui.js'

export default {
  name: 'MoodSheet',
  props: {
    dayKey: { type: String, required: true }
  },
  data() {
    const me = S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId
    const m = peek(this.dayKey, me).mood || 3
    return {
      me,
      title: '今天心情怎么样？',
      labels: MOODS.slice(1),
      sendText: '记下心情',
      thanks: '记下了！',
      sent: false,
      value: (m - 1) * 20 + 10,
      step: m - 1,
      n: 0,
      sendN: 0
    }
  },
  computed: {
    cfg() {
      return { n: this.n, v: this.value, labels: this.labels, sendN: this.sendN }
    },
    /* 小程序端：滑块对应的大表情文字 */
    emoji() {
      return MOOD_EMOJI[(this.step | 0) + 1] || '😐'
    }
  },
  mounted() {
    // 等表情和滑条画出来之后，把当前的档位写上去
    this.n++
  },
  methods: {
    /* 小程序端：滑块拖动时记下档位 */
    onSlide(e) {
      const v = e && e.detail ? e.detail.value : this.value
      this.value = v
      this.step = Math.max(0, Math.min(4, Math.round(v / 25)))
    },
    onStep(step) {
      this.step = step
    },
    send() {
      this.sendN++
      const step = Math.max(0, Math.min(4, this.step | 0))
      setMood(this.dayKey, this.me, step + 1)
      this.sent = true
      setTimeout(() => { UI.sheet = null }, 950)
    }
  }
}
</script>

<script module="mood" lang="renderjs">
const FACE = '<svg class="u380-face" viewBox="0 0 132 132" aria-hidden="true">' +
  '<circle class="hd" cx="66" cy="66" r="62"/>' +
  '<ellipse class="ck" cx="34" cy="82" rx="11" ry="7"/><ellipse class="ck" cx="98" cy="82" rx="11" ry="7"/>' +
  '<path class="ft br l"/><path class="ft br r"/>' +
  '<ellipse class="ey l" cx="46" cy="60" rx="6" ry="8"/><ellipse class="ey r" cx="86" cy="60" rx="6" ry="8"/>' +
  '<path class="ft ea" d="M37 63 Q46 52 55 63 M77 63 Q86 52 95 63"/>' +
  '<path class="ft mo"/>' +
  '<defs><clipPath class="mc"><path class="mp"/></clipPath></defs>' +
  '<ellipse class="tg" cx="66" rx="11" ry="7"/>' +
  '</svg>'

export default {
  data() {
    return { n: 0, sendN: 0 }
  },
  methods: {
    onCfg(nv, ov, owner) {
      if (!nv) return
      const root = document.getElementById('u380')
      if (!root) return
      this.owner = this.$ownerInstance || owner
      if (nv.n !== this.n) {
        this.n = nv.n
        this.build(root, nv)
      }
      if (nv.sendN !== this.sendN) {
        this.sendN = nv.sendN
        this.nod()
      }
    },
    /* 以下和原元素的脚本一致 */
    build(root, o) {
      const LABELS = o.labels || ['很糟', '不太好', '一般', '还不错', '超棒']
      root.querySelector('.u380-facewrap').innerHTML = FACE
      const lbs = root.querySelector('.u380-lb')
      lbs.innerHTML = LABELS.map(function () { return '<span></span>' }).join('')
      Array.prototype.forEach.call(lbs.children, function (s, i) { s.textContent = LABELS[i] })
      root.querySelector('.u380-sl').innerHTML = '<input class="u380-r" type="range" min="0" max="100" value="55" aria-label="心情">'

      const r = root.querySelector('.u380-r'), face = root.querySelector('.u380-face')
      const mo = face.querySelector('.mo'), bl = face.querySelector('.br.l'), br = face.querySelector('.br.r')
      const el = face.querySelector('.ey.l'), er = face.querySelector('.ey.r'), cks = face.querySelectorAll('.ck')
      const ea = face.querySelector('.ea'), tg = face.querySelector('.tg'), mp = face.querySelector('.mp'), mc = face.querySelector('.mc')
      const cid = 'u380' + Math.random().toString(36).slice(2, 7)
      mc.id = cid
      tg.setAttribute('clip-path', 'url(#' + cid + ')')
      const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const self = this
      this.face = face
      this.rm = rm
      let shown = o.v != null ? o.v : 55
      this.target = shown
      this.lastStep = -1
      r.value = shown

      function mix(a, b, t) { return a + (b - a) * t }
      function hex(c1, c2, t) {
        const a = [parseInt(c1.slice(1, 3), 16), parseInt(c1.slice(3, 5), 16), parseInt(c1.slice(5, 7), 16)]
        const b = [parseInt(c2.slice(1, 3), 16), parseInt(c2.slice(3, 5), 16), parseInt(c2.slice(5, 7), 16)]
        return 'rgb(' + a.map(function (v, i) { return Math.round(mix(v, b[i], t)) }).join(',') + ')'
      }
      function cl(x) { return Math.max(0, Math.min(1, x)) }
      function draw(v) {
        const t = v / 100
        const tilt = t < 0.5 ? mix(9, 0, t / 0.5) : 0, by = 40 - Math.max(0, t - 0.5) * 12, arc = t > 0.5 ? -(t - 0.5) * 9 : 0
        bl.setAttribute('d', 'M34 ' + (by - tilt).toFixed(1) + ' Q45 ' + (by + arc).toFixed(1) + ' 56 ' + (by + tilt).toFixed(1))
        br.setAttribute('d', 'M98 ' + (by - tilt).toFixed(1) + ' Q87 ' + (by + arc).toFixed(1) + ' 76 ' + (by + tilt).toFixed(1))
        const sq = cl((t - 0.6) / 0.2), happy = t >= 0.8
        ;[el, er].forEach(function (e) {
          e.setAttribute('ry', mix(8, 2.2, sq).toFixed(2))
          e.setAttribute('rx', mix(6, 7.5, sq).toFixed(2))
          e.setAttribute('opacity', happy ? 0 : 1)
        })
        ea.setAttribute('opacity', happy ? 1 : 0)
        const curve = mix(-16, 14, cl(t / 0.68)), w = mix(20, 27, t), y = mix(98, 90, t), open = cl((t - 0.68) / 0.28)
        const cu = mix(curve, 6, open), clw = mix(cu, 46, open), wl = w + open * 3
        const md = 'M' + (66 - wl).toFixed(1) + ' ' + y.toFixed(1) + ' Q66 ' + (y + cu).toFixed(1) + ' ' + (66 + wl).toFixed(1) + ' ' + y.toFixed(1) +
          ' C' + (66 + wl * 0.8).toFixed(1) + ' ' + (y + clw * 0.68).toFixed(1) + ' ' + (66 - wl * 0.8).toFixed(1) + ' ' + (y + clw * 0.68).toFixed(1) +
          ' ' + (66 - wl).toFixed(1) + ' ' + y.toFixed(1) + 'Z'
        mo.setAttribute('d', md)
        mp.setAttribute('d', md)
        tg.setAttribute('cy', (y + clw * 0.44).toFixed(1))
        tg.setAttribute('rx', (wl * 0.46).toFixed(1))
        tg.setAttribute('opacity', cl((open - 0.3) * 2.5).toFixed(2))
        cks.forEach(function (c) { c.setAttribute('opacity', Math.max(0, (t - 0.5) * 1.6).toFixed(2)) })
        root.style.setProperty('--bg', t < 0.5 ? hex('#FF8787', '#FFD43B', t * 2) : hex('#FFD43B', '#69DB7C', (t - 0.5) * 2))
        const step = Math.min(4, Math.floor(t * 5))
        if (step !== self.lastStep) {
          self.lastStep = step
          Array.prototype.forEach.call(lbs.children, function (s) { s.style.transform = 'translateY(' + (-26 * step) + 'px)' })
          r.setAttribute('aria-valuetext', LABELS[step])
          if (self.owner && self.owner.callMethod) self.owner.callMethod('onStep', step)
        }
      }
      const tick = function () {
        self.raf = 0
        if (!root.isConnected) return
        shown += (self.target - shown) * 0.25
        if (Math.abs(self.target - shown) < 0.2) shown = self.target
        else self.raf = requestAnimationFrame(tick)
        draw(shown)
      }
      r.addEventListener('input', function () {
        self.target = +r.value
        if (rm) { shown = self.target; draw(shown) }
        else if (!self.raf) self.raf = requestAnimationFrame(tick)
      })
      this.draw = draw
      this.shown = function (v) { shown = v }
      draw(shown)
    },
    /* 按下按钮：脸点一下头 */
    nod() {
      if (this.face && !this.rm && this.face.animate) {
        this.face.animate([{ transform: 'none' }, { transform: 'translateY(8px) rotate(-3deg)', offset: 0.3 }, { transform: 'translateY(-4px)', offset: 0.6 }, { transform: 'translateY(6px)', offset: 0.8 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' })
      }
    }
  }
}
</script>
