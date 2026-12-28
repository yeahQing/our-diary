/* 爱同框 · 页面外壳。
   设计稿把三个标签页、底部导航、轻提示、大图、弹层、当日详情、首次引导都放在同一个「手机」容器里；
   这里也一样：一个页面里装下全部，切标签只是换显示哪一块，各页面的状态都还在。 */
<template>
  <view class="app ux" :data-theme="theme.dark ? 'dark' : 'light'" :data-page="pageName" :style="rootStyle">
    <!-- 登录优先：没登录（或登录过期）只见登录页，登录后才进主界面 -->
    <LoginView v-if="needLogin" />
    <template v-else-if="authChecked">
      <view class="pages">
      <TodayView ref="today" :on="S.page === 0" @seal="UI.sheet = 'seal'" @mood="UI.sheet = 'mood'" @day="openDay(todayKey)" />
      <MemoriesView v-if="built" :on="S.page === 1" @calendar="UI.sheet = 'calendar'" />
      <UsView :on="S.page === 2" />
    </view>

    <TabBar :cur="S.page" :dot="syncNotice > 0 && S.page !== 0" :us-dot="usDot && S.page !== 2" @change="switchPage" />
    <Toasts />
    <Lightbox />
    <DayDetail :day-key="UI.day || ''" :open="UI.dayOpen" @close="closeDay" />

    <Sheet title="账号" :visible="UI.sheet === 'account'" @close="UI.sheet = null">
      <AccountSheet v-if="UI.sheet === 'account'" />
    </Sheet>
    <Sheet title="我的资料" :visible="UI.sheet === 'profile'" @close="UI.sheet = null">
      <ProfileSheet v-if="UI.sheet === 'profile'" />
    </Sheet>
    <Sheet title="TA 的资料" :visible="UI.sheet === 'partner'" @close="UI.sheet = null">
      <PartnerSheet v-if="UI.sheet === 'partner'" />
    </Sheet>
    <Sheet title="备份与恢复" :visible="UI.sheet === 'backup'" @close="UI.sheet = null">
      <BackupSheet v-if="UI.sheet === 'backup'" @close="UI.sheet = null" />
    </Sheet>
    <Sheet title="清空全部记录" :visible="UI.sheet === 'clear'" @close="UI.sheet = null">
      <view class="clr">
        <text class="clr-t">这会删除这台手机上的所有记录，包括你自己写的，删了找不回来。</text>
        <text v-if="pairedNow" class="clr-t">已同步到云端的记录也会一起删除，TA 那边也会消失。</text>
        <view class="clr-cancel" role="button" @tap="UI.sheet = null"><text>先不清</text></view>
        <view class="clr-danger" role="button" @tap="clearAllNow"><text>全部清空</text></view>
      </view>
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
    </template>
    <!-- 核对登录态期间的一瞬：不闪主界面，也不闪登录页 -->
    <view v-else class="boot" aria-hidden="true"><text class="boot-t">爱同框</text></view>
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
import ProfileSheet from '../../components/ProfileSheet.vue'
import PartnerSheet from '../../components/PartnerSheet.vue'
import BackupSheet from '../../components/BackupSheet.vue'
import LoginView from '../../components/LoginView.vue'
import { S, init, finishSetup, personStyle, toast, clearAll, switchAccount, restoreProfileFromCloud } from '../../js/store.js'
import { theme } from '../../js/theme.js'
import { UI, closeDay, openDay } from '../../js/ui.js'
import { LB, closeLB } from '../../js/lightbox.js'
import { keyOf } from '../../js/util.js'
import { initAuth, auth, setLoginDoneHandler, refreshPair, expireSession } from '../../js/auth.js'
import { initSync, sync, clearNotice, syncSetActive, pullNow, pushProfileNow } from '../../js/sync.js'

const NAMES = ['today', 'memories', 'us']

export default {
  components: {
    TabBar, Toasts, Lightbox, DayDetail, Sheet, SealSheet, MoodSheet, CalendarSheet,
    TodayView, MemoriesView, UsView, Onboarding, AccountSheet, PairSheet, ProfileSheet, PartnerSheet, BackupSheet, LoginView
  },
  data() {
    return { S, UI, theme, sync, built: false, sb: 0, now: Date.now(), authChecked: false }
  },
  computed: {
    pageName() { return NAMES[S.page] || 'today' },
    todayKey() { return keyOf(new Date(this.now)) },
    syncNotice() { return sync.notice },
    /* 是否已配对（模板里不能直接用 import 进来的 auth，得走 computed） */
    pairedNow() { return !!auth.paired },
    /* 登录门禁：核对完登录态后，没登录就只显示登录页 */
    needLogin() {
      return this.authChecked && !auth.on
    },
    /* 「我们」页签的红点：TA 发来的关系修改还挂着待我处理 */
    usDot() {
      const p = S.profile
      return !!(p && p.relationPending && p.relationBy && auth.uid && p.relationBy !== auth.uid)
    },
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
    // 登录完成的交接：不用组件事件（登录页会在 auth.on 变真时被卸载，$emit 会丢），
    // 走 auth.js 的模块级回调
    const self0 = this
    setLoginDoneHandler(function (o) { self0.onLoginDone(o) })
    // 登录优先：先核对登录态。已登录直接起同步引擎进主界面；
    // 没登录只出登录页，等登录成功（onLoginDone）再起引擎
    const self = this
    initAuth().then(function () {
      self.authChecked = true
      if (auth.on) {
        // 会话恢复：本机数据换到这个账号名下（同一个账号接着用它原来的数据；本机没有
        // 它的资料时直接用云端身份重建，别再逼已注册的用户重走引导）
        const r = switchAccount(auth.uid)
        if (r.ok) {
          // 老版本留下的资料被认领：那会儿资料推送失败是不重试的，本机可能比云端新
          //（比如刚换的头像没推上去），所以先把本机的推上去一次；之后一律以云端为准
          if (r.adopted) pushProfileNow()
          if (!r.has && auth.nickname) restoreProfileFromCloud(auth.uid, auth.nickname, auth.color, auth.avatar)
          initSync()
        }
      }
    })
    // now 必须活着：过了零点，封存/心情/当日详情都要落到「新的一天」而不是昨天
    this._dayTick = setInterval(function () { self.now = Date.now() }, 30000)
    // 状态栏的高度：App 和小程序都是自定义导航、页面从屏幕最顶上开始画，都要让出状态栏。
    // 小程序端优先用新 API getWindowInfo，再退 getSystemInfoSync；两个都拿不到就给 25px 保底
    // #ifndef H5
    let h = 0
    try {
      const w = uni.getWindowInfo ? uni.getWindowInfo() : null
      if (w && w.statusBarHeight > 0) h = w.statusBarHeight
    } catch (e) { }
    if (!h) {
      try {
        const s = uni.getSystemInfoSync() || {}
        if (s.statusBarHeight > 0) h = s.statusBarHeight
      } catch (e) { }
    }
    this.sb = h > 0 ? h : 25
    // #endif
  },
  beforeUnmount() {
    clearInterval(this._dayTick)
  },
  /* 回到前台：轮询提到 8 秒并立刻拉一次，TA 的新内容更快看到 */
  onShow() {
    if (auth.on) {
      syncSetActive(true)
      pullNow().catch(function () { })
    }
  },
  /* 退到后台：轮询降到 30 秒，省流量省云额度 */
  onHide() {
    syncSetActive(false)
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
      // 给这份资料打上账号归属戳：以后换账号登录时，这份数据会被归到这个账号名下
      o.uid = auth.uid
      finishSetup(o)
      toast('都准备好了，写下今天的第一条吧')
      // 已登录的话，把引导里选的资料（昵称/专属色/头像）同步一份到云端，TA 那边才看得到。
      // 要先推、再起同步引擎：引擎启动时会用云端资料覆盖本机，得先让这次改动推上去
      if (auth.on) {
        pushProfileNow()
        // 资料设置好之后同步引擎才起得来（刚登录时资料还没好），所以这里要再起一次
        initSync()
      }
      const self = this
      setTimeout(function () {
        const t = self.$refs.today
        if (t) t.focusInput()
      }, 450)
    },
    /* 登录/注册一成功就回到这里（auth.js 的模块回调，见 onLoad）。顺序很重要：
       ① 先把本机数据换到这个账号名下——同一个账号接着用它原来的数据，换过账号就把
          上一份归档、换成这个账号自己的；
       ② 已注册的账号直接用云端身份（昵称/专属色/头像）建好资料进主界面，不用再填一遍；
          只有新注册、本机又没有资料的账号才走引导；
       ③ 最后才起同步引擎。反过来做的话，新账号的云端记录会被写进上一个账号的本机数据里。 */
    onLoginDone(o) {
      const self = this
      this.authChecked = false      // 换数据期间显示启动页，别让上一个账号的名字和记录冒出来
      const r = switchAccount(auth.uid)
      if (!r.ok) {
        // 上一个账号的数据没能归档（本机存储写不进去）：宁可不切换，也不能把它弄丢
        expireSession()
        this.authChecked = true
        toast('手机存储空间不足，没能切换账号。清理空间后才能登录其他账号')
        return
      }
      refreshPair().then(function () {
        if (!r.has && o && o.mode === 'login' && auth.nickname) {
          restoreProfileFromCloud(auth.uid, auth.nickname, auth.color, auth.avatar)
        }
        UI.sheet = null
        S.page = 0
        self.authChecked = true
        initSync()
      })
    },
    /* 清空全部记录（危险弹层里的确认按钮）：清本机 + 推墓碑删云端 */
    clearAllNow() {
      clearAll()
      S.viewer = 'me'
      UI.sheet = null
      toast('已全部清空')
    }
  }
}
</script>
