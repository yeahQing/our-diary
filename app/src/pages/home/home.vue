/* 两人日记 · 页面外壳。
   设计稿把三个标签页、底部导航、轻提示、大图、弹层、当日详情、首次引导都放在同一个「手机」容器里；
   这里也一样：一个页面里装下全部，切标签只是换显示哪一块，各页面的状态都还在。 */
<template>
  <view class="app ux" :data-theme="theme.dark ? 'dark' : 'light'" :data-page="pageName" :style="rootStyle">
    <view class="pages">
      <TodayView ref="today" :on="S.page === 0" @seal="UI.sheet = 'seal'" @mood="UI.sheet = 'mood'" @day="openDay(todayKey)" />
      <MemoriesView v-if="built" :on="S.page === 1" @calendar="UI.sheet = 'calendar'" />
      <UsView :on="S.page === 2" />
    </view>

    <TabBar :cur="S.page" :dot="syncNotice > 0 && S.page !== 0" @change="switchPage" />
    <Toasts />
    <Lightbox />
    <DayDetail :day-key="UI.day || ''" :open="UI.dayOpen" @close="closeDay" />

    <Sheet title="账号" :visible="UI.sheet === 'account'" @close="UI.sheet = null">
      <AccountSheet v-if="UI.sheet === 'account'" />
    </Sheet>
    <Sheet title="配对" :visible="UI.sheet === 'pair'" @close="UI.sheet = null">
      <PairSheet v-if="UI.sheet === 'pair'" />
    </Sheet>
    <Sheet title="封存今天" :visible="UI.sheet === 'seal'" @close="UI.sheet = null">
      <SealSheet v-if="UI.sheet === 'seal'" :day-key="todayKey" />
      <text class="app-note">头像亮着的人已经封存今天。封存只是告诉 TA「我写完了」，之后随时能解除。</text>
    </Sheet>
    <Sheet title="今天的心情" :visible="UI.sheet === 'mood'" @close="UI.sheet = null">
      <MoodSheet v-if="UI.sheet === 'mood'" :day-key="todayKey" />
    </Sheet>
    <Sheet title="按月回溯" :visible="UI.sheet === 'calendar'" @close="UI.sheet = null">
      <CalendarSheet v-if="UI.sheet === 'calendar'" />
      <text class="app-note">带小圆点的日子有记录，点一下回到那天</text>
    </Sheet>

    <Onboarding v-if="!S.profile.setup" @done="onSetupDone" />
  </view>
</template>

<script>
import TabBar from '../../components/TabBar.vue'
import Toasts from '../../components/Toasts.vue'
import Lightbox from '../../components/Lightbox.vue'
import DayDetail from '../../components/DayDetail.vue'
import Sheet from '../../components/Sheet.vue'
import SealSheet from '../../components/SealSheet.vue'
import MoodSheet from '../../components/MoodSheet.vue'
import CalendarSheet from '../../components/CalendarSheet.vue'
import TodayView from '../../components/TodayView.vue'
import MemoriesView from '../../components/MemoriesView.vue'
import UsView from '../../components/UsView.vue'
import Onboarding from '../../components/Onboarding.vue'
import AccountSheet from '../../components/AccountSheet.vue'
import PairSheet from '../../components/PairSheet.vue'
import { S, init, finishSetup, personStyle, toast } from '../../js/store.js'
import { theme } from '../../js/theme.js'
import { UI, closeDay, openDay } from '../../js/ui.js'
import { LB, closeLB } from '../../js/lightbox.js'
import { keyOf } from '../../js/util.js'
import { initAuth } from '../../js/auth.js'
import { initSync, sync, clearNotice } from '../../js/sync.js'

const NAMES = ['today', 'memories', 'us']

export default {
  components: {
    TabBar, Toasts, Lightbox, DayDetail, Sheet, SealSheet, MoodSheet, CalendarSheet,
    TodayView, MemoriesView, UsView, Onboarding, AccountSheet, PairSheet
  },
  data() {
    return { S, UI, theme, sync, built: false, sb: 0, now: Date.now() }
  },
  computed: {
    pageName() { return NAMES[S.page] || 'today' },
    todayKey() { return keyOf(new Date(this.now)) },
    syncNotice() { return sync.notice },
    rootStyle() {
      const st = personStyle()
      st['--sb'] = this.sb + 'px'
      return st
    }
  },
  watch: {
    'S.page'(i) {
      // 回忆页第一次打开时才渲染（内容多），之后一直留着
      if (i === 1) this.built = true
    }
  },
  onLoad() {
    init()
    // 登录态（有的话）恢复，然后起同步引擎
    initAuth().then(function () { initSync() })
    // 状态栏的高度：App 上页面是从屏幕最顶上开始画的
    // #ifdef APP-PLUS
    try {
      const h = (uni.getSystemInfoSync() || {}).statusBarHeight
      this.sb = h > 0 ? h : 24
    } catch (e) {
      this.sb = 24
    }
    // #endif
  },
  /* 安卓的返回键 / 返回手势：从最上面的一层开始关，都关了再退出 */
  onBackPress() {
    if (LB.req) { closeLB(); return true }
    if (UI.sheet) { UI.sheet = null; return true }
    if (UI.dayOpen) { closeDay(); return true }
    if (S.page !== 0) { S.page = 0; return true }
    return false
  },
  methods: {
    closeDay() { closeDay() },
    switchPage(i) {
      S.page = i
      if (i === 0) clearNotice()
    },
    onSetupDone(o) {
      if (!o.name) return
      finishSetup(o)
      toast('都准备好了，写下今天的第一条吧')
      const self = this
      setTimeout(function () {
        const t = self.$refs.today
        if (t) t.focusInput()
      }, 450)
    }
  }
}
</script>
