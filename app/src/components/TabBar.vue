<!-- Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041 -->
<!-- 底部导航：凸起的圆钮停在选中的标签上方，标签栏上挖出缺口。
     原元素用脚本算出每个标签的中心点，圆钮和缺口跟着弹过去；这里改成用样式算中心点（见 app.css）。 -->
<template>
  <view class="tabbar">
    <view class="ux u041 app-tabbar" :style="{ '--x': x }">
      <view class="u041-shadow" aria-hidden="true"></view>
      <view class="u041-bar" aria-hidden="true"></view>
      <view class="u041-bub" aria-hidden="true"></view>
      <view class="u041-tabs" role="tablist" aria-label="底部导航">
        <view class="u041-li" v-for="(t, i) in tabs" :key="t.label" role="none">
          <view class="u041-tab" role="tab" :aria-selected="i === cur ? 'true' : 'false'" @tap="pick(i)">
            <AppIcon class="u041-ic" :name="t.icon" :color="i === cur ? 'ink' : 'inkLight'" />
            <view v-if="(t.label === '今日' && dot && cur !== 0) || (t.label === '我们' && usDot && cur !== 2)" class="app-badge" aria-hidden="true"></view>
            <text class="u041-lab">{{ t.label }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'

const TABS = [
  { icon: 'tab-sun', label: '今日' },
  { icon: 'tab-clock', label: '回忆' },
  { icon: 'tab-pair', label: '我们' }
]

export default {
  name: 'TabBar',
  components: { AppIcon },
  props: {
    cur: { type: Number, default: 0 },
    dot: Boolean,         // 今日页签上的新消息小红点
    usDot: Boolean        // 我们页签上的待办红点（比如 TA 发来的关系修改待确认）
  },
  emits: ['change'],
  data() {
    return { tabs: TABS }
  },
  computed: {
    /* 标签栏两侧各留 14px，三个标签等宽：第 i 个标签的中心点 */
    x() {
      const k = (this.cur + 0.5) / this.tabs.length
      return 'calc(14px + (100% - 28px) * ' + k.toFixed(4) + ')'
    }
  },
  methods: {
    pick(i) {
      if (i !== this.cur) this.$emit('change', i)
    }
  }
}
</script>
