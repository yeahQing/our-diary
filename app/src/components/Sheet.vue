/* 底部弹层：页面设计稿自带的容器（不属于 Lucian 元素）。
   从底部滑上来，点遮罩或右上角关闭。内容用插槽放进来，每次打开都重新渲染。 */
<template>
  <view v-if="live" class="sheet" :class="{ 'is-in': on }">
    <view class="sheet-scrim" @tap="close"></view>
    <view class="sheet-box" role="dialog" aria-modal="true" :aria-label="title">
      <view class="sheet-hd">
        <text class="sheet-t">{{ title }}</text>
        <AppIcon class="sheet-x" name="icon-x" color="ink" aria-label="关闭" @tap="close" />
      </view>
      <slot></slot>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { ICON } from '../js/icons.js'

export default {
  name: 'Sheet',
  components: { AppIcon },
  props: {
    title: { type: String, default: '' },
    visible: Boolean
  },
  emits: ['close'],
  data() {
    return { live: false, on: false, ICON }
  },
  watch: {
    visible: {
      immediate: true,
      handler(v) {
        clearTimeout(this.t1)
        clearTimeout(this.t2)
        if (v) {
          // 先按「还在屏幕下面」的样子渲染出来，下一帧再滑上来，动画才会播
          this.live = true
          this.t1 = setTimeout(() => { this.on = true }, 40)
        } else if (this.live) {
          this.on = false
          this.t2 = setTimeout(() => { this.live = false }, 520)
        }
      }
    }
  },
  methods: {
    close() {
      if (this.on) this.$emit('close')
    }
  }
}
</script>
