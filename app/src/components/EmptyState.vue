<!-- Lucian UX/UI Prompt #440 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#440 -->
<!-- 首次进入的空状态：文件夹轻轻漂浮；按下按钮，一张纸落进文件夹、文件夹弹一下、迸出几点星光。
     原元素按下即「创建第一个项目」，这里改成「写下第一条」，由页面决定按下后做什么。 -->
<template>
  <view class="ux u440 app-empty" :class="{ 'is-done': done }">
    <view class="u440-ill" aria-hidden="true">
      <view class="u440-svg" v-html="ill"></view>
      <view class="u440-burst" v-html="burst"></view>
    </view>
    <view class="u440-h">
      <text class="u440-b" :aria-hidden="done ? 'true' : 'false'">{{ empty }}</text>
      <text class="u440-b" aria-hidden="true">{{ doneText }}</text>
    </view>
    <view class="u440-go" @tap="go">
      <AppIcon class="sv" name="plus" color="white" />
      <text>{{ done ? open : create }}</text>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { EMPTY_IL, BURST, PLUS } from '../js/icons.js'

export default {
  name: 'EmptyState',
  components: { AppIcon },
  props: {
    empty: { type: String, default: '今天还没有记录' },
    doneText: { type: String, default: '好，从一句话开始' },
    create: { type: String, default: '写下第一条' },
    open: { type: String, default: '继续写' }
  },
  emits: ['go'],
  data() {
    return { done: false, ill: EMPTY_IL, burst: BURST, PLUS }
  },
  methods: {
    go() {
      // 再按一次：重播一遍纸张落下的动画
      if (this.done) {
        this.done = false
        setTimeout(() => { this.done = true }, 50)
      } else {
        this.done = true
      }
      this.$emit('go')
    }
  }
}
</script>
