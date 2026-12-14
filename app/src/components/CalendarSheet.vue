<!-- Lucian UX/UI Prompt #431 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#431 -->
<!-- 月份日历，用来「按月回溯」。原元素是预约用的：只能选今天以后的日期。
     这里反过来：只能点有记录的过去日子；点某一天，选择圆会弹过去，然后由页面跳到那一天。 -->
<template>
  <view class="ux u431">
    <view class="u431-c">
      <view class="u431-hd">
        <text class="u431-b" aria-live="polite">{{ head }}</text>
        <view class="u431-nav" :class="{ 'is-off': !canPrev }" aria-label="上个月" @tap="shift(-1)"><AppIcon name="chev_l" color="ink" size="16px" /></view>
        <view class="u431-nav" :class="{ 'is-off': !canNext }" aria-label="下个月" @tap="shift(1)"><AppIcon name="chev_r" color="ink" size="16px" /></view>
      </view>
      <view class="u431-wk" aria-hidden="true">
        <view class="u431-wd" v-for="w in WD" :key="w">{{ w }}</view>
      </view>
      <view class="u431-gw">
        <view class="u431-sel" aria-hidden="true" :style="selStyle"></view>
        <view class="u431-g" :key="vy + '-' + vm" :class="anim" role="grid" aria-label="日期">
          <view
            v-for="(d, i) in cells"
            :key="i"
            class="u431-d"
            :class="dCls(d, i)"
            role="gridcell"
            :aria-selected="sel === keyOfCell(d) ? 'true' : 'false'"
            :aria-current="d && keyOfCell(d) === today ? 'date' : 'false'"
            @tap="pick(d)"
          >
            <text v-if="d">{{ d }}</text>
          </view>
        </view>
      </view>
    </view>
    <text class="u431-live" role="status">{{ live }}</text>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { CHEV_L, CHEV_R } from '../js/icons.js'
import { dayList } from '../js/store.js'
import { UI, jumpTo } from '../js/ui.js'
import { keyOf, calCells } from '../js/util.js'

const WD = ['日', '一', '二', '三', '四', '五', '六']
const WDF = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const MON = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']
const ROW = 32      // 日历里一行的高度，和元素样式里的 grid-template-rows 一致

export default {
  name: 'CalendarSheet',
  components: { AppIcon },
  data() {
    const now = new Date()
    const list = dayList()
    const has = {}
    list.forEach(function (d) { has[d.key] = 1 })
    const first = list.length ? list[0] : { y: now.getFullYear(), m: now.getMonth() + 1 }
    return {
      WD, CHEV_L, CHEV_R,
      vy: now.getFullYear(), vm: now.getMonth() + 1,
      firstY: first.y, firstM: first.m,
      lastY: now.getFullYear(), lastM: now.getMonth() + 1,
      today: keyOf(now),
      has,
      sel: null,
      anim: '',
      cw: 44,
      live: ''
    }
  },
  computed: {
    head() { return this.vy + '年' + MON[this.vm - 1] + '月' },
    cells() { return calCells(this.vy, this.vm) },
    canPrev() { return this.vy * 12 + this.vm > this.firstY * 12 + this.firstM },
    canNext() { return this.vy * 12 + this.vm < this.lastY * 12 + this.lastM },
    selStyle() {
      let col = -1, row = -1
      const k = this.sel
      if (k && +k.slice(0, 4) === this.vy && +k.slice(5, 7) === this.vm) {
        const day = +k.slice(8, 10)
        this.cells.forEach(function (d, i) { if (d === day) { col = i % 7; row = Math.floor(i / 7) } })
      }
      return {
        '--sx': (col * this.cw).toFixed(1) + 'px',
        '--sy': (row * ROW) + 'px',
        '--ss': col < 0 ? 0 : 1
      }
    }
  },
  mounted() {
    // 日期格子的宽度 = 整个日历的宽度 ÷ 7，选择圆要按它来定位
    const self = this
    setTimeout(function () {
      uni.createSelectorQuery().in(self).select('.u431-g').boundingClientRect(function (r) {
        if (r && r.width) self.cw = r.width / 7
      }).exec()
    }, 60)
  },
  methods: {
    keyOfCell(d) {
      return d ? this.vy + '-' + (this.vm < 10 ? '0' : '') + this.vm + '-' + (d < 10 ? '0' : '') + d : ''
    },
    dCls(d, i) {
      if (!d) return {}
      const k = this.keyOfCell(d)
      const has = !!this.has[k]
      return { 'is-rec': has, 'is-off': !has || k > this.today }
    },
    shift(n) {
      const y = n > 0 ? (this.vm === 12 ? this.vy + 1 : this.vy) : (this.vm === 1 ? this.vy - 1 : this.vy)
      const m = n > 0 ? (this.vm === 12 ? 1 : this.vm + 1) : (this.vm === 1 ? 12 : this.vm - 1)
      if (y * 12 + m < this.firstY * 12 + this.firstM || y * 12 + m > this.lastY * 12 + this.lastM) return
      this.vy = y
      this.vm = m
      this.anim = n > 0 ? 'is-l' : 'is-r'
    },
    pick(d) {
      if (!d) return
      const k = this.keyOfCell(d)
      if (!this.has[k] || k > this.today) return
      this.sel = k
      const date = new Date(this.vy, this.vm - 1, d)
      this.live = this.vm + '月' + d + '日 ' + WDF[date.getDay()]
      // 等选择圆弹过去之后再关闭弹层
      setTimeout(function () {
        UI.sheet = null
        jumpTo(k)
      }, 300)
    }
  }
}
</script>
