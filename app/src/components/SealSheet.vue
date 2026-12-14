<!-- Lucian UX/UI Prompt #350 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#350 -->
<!-- 封存今天的开关。原元素是「分享 / 设为私密」的锁：锁开 = 已分享。
     这里反过来用：锁合上 = 今天已封存。两段动画原样保留，只是对调了触发时机。
     原设计稿用网页动画接口播放这两段动画，这里改成样式动画（关键帧、时长、曲线照搬，见 app.css）。 -->
<template>
  <view
    class="ux u350"
    :class="{ 'is-open': sealed, 'is-pulse': pulse, 'a-seal': anim === 'seal', 'a-unseal': anim === 'unseal' }"
  >
    <view
      class="u350-lk"
      role="button"
      :aria-label="sealed ? '解除封存' : '封存今天'"
      :aria-pressed="sealed ? 'true' : 'false'"
      @tap="toggle"
    >
      <view class="u350-ring" aria-hidden="true"></view>
      <AppIcon class="sv" name="icon-lock" :color="sealed ? 'mint' : 'ink'" />
    </view>
    <text class="u350-f">{{ title }}</text>
    <view class="u350-st">
      <text class="u350-tag">{{ sealed ? '我已封存' : '我还在写' }}</text>
      <text class="u350-tag u350-tag2">{{ them ? 'TA 已封存' : 'TA 还在写' }}</text>
    </view>
    <view class="u350-ppl" aria-hidden="true">
      <view class="u350-av" :class="{ 'is-on': sealed }" :style="av(0, '--me', '--me-soft')"></view>
      <view class="u350-av" :class="{ 'is-on': them }" :style="av(1, '--them', '--them-soft')"></view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { LOCK } from '../js/icons.js'
import { S, setSealed, peek, toast } from '../js/store.js'
import { UI } from '../js/ui.js'
import { dateOf } from '../js/util.js'

export default {
  name: 'SealSheet',
  components: { AppIcon },
  props: {
    dayKey: { type: String, required: true }
  },
  data() {
    const me = S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId
    const other = S.viewer === 'them' ? S.profile.selfId : S.profile.partnerId
    const d = dateOf(this.dayKey)
    return {
      LOCK, me, other,
      sealed: peek(this.dayKey, me).sealed,
      them: peek(this.dayKey, other).sealed,
      pulse: false,
      anim: '',
      title: (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + '日一二三四五六'.charAt(d.getDay())
    }
  },
  methods: {
    av(i, a, b) {
      return { '--i': i, '--a': 'var(' + a + ')', '--b': 'var(' + b + ')' }
    },
    toggle() {
      this.sealed = !this.sealed
      clearTimeout(this.at)
      clearTimeout(this.ct)
      const to = this.sealed
      this.anim = ''
      // 等样式回到起始姿势后再播动画
      this.$nextTick(() => { this.anim = to ? 'seal' : 'unseal' })
      if (to) {
        this.pulse = false
        setTimeout(() => { this.pulse = true; this.at = setTimeout(() => { this.pulse = false }, 900) }, 440)
      }
      setSealed(this.dayKey, this.me, to)
      const self = this
      this.ct = setTimeout(function () {
        UI.sheet = null
        toast(to
          ? { text: '今天已封存', undone: '已解除封存', onUndo: () => setSealed(self.dayKey, self.me, false) }
          : { text: '已解除封存，可以继续写', undone: '已重新封存', onUndo: () => setSealed(self.dayKey, self.me, true) })
      }, to ? 1250 : 800)
    }
  }
}
</script>
