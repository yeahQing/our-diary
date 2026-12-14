/* 我们：两个人用得到的设置——关系、专属色、外观、和 TA 同步、备份 */
<template>
  <view class="page us" :class="{ 'is-on': on }">
    <scroll-view class="us-wrap" scroll-y>
      <view class="us-hd">
        <text class="us-h1">我们</text>
        <text class="us-sub">两个人的空间，只有你们能看到</text>
      </view>

      <view class="us-pair">
        <view class="us-avs">
          <view class="us-av l" :style="avStyle(selfId())"><text>{{ shortName(selfId()) }}</text></view>
          <view class="us-av r" :style="avStyle(otherId())"><text>{{ shortName(otherId()) }}</text></view>
        </view>
        <view>
          <text class="us-names">{{ nameOf(selfId()) || '我' }} · {{ nameOf(otherId()) || 'TA' }}</text>
          <text class="us-small">{{ S.profile.relation }}</text>
          <text class="us-small">{{ since }} 开始 · 已记录 {{ st.days }} 天</text>
        </view>
      </view>

      <text class="us-sec">关系</text>
      <view class="us-box">
        <view class="us-chips">
          <view
            v-for="r in RELATIONS"
            :key="r"
            class="us-chip"
            :class="{ 'is-on': S.profile.relation === r }"
            :aria-pressed="S.profile.relation === r ? 'true' : 'false'"
            @tap="setRel(r)"
          ><text>{{ r }}</text></view>
        </view>
      </view>

      <text class="us-sec">专属色</text>
      <view class="us-box">
        <text class="us-bt">{{ nameOf(selfId()) || '我' }}（我）</text>
        <view class="us-chips">
          <view
            v-for="(c, i) in MY_COLORS"
            :key="c"
            class="us-chip"
            :class="{ 'is-on': S.profile.color === i }"
            @tap="setColor('color', i)"
          ><view class="app-dot" :style="{ background: COLORS.me[i][1] }"></view><text>{{ c }}</text></view>
        </view>
      </view>
      <view class="us-box">
        <text class="us-bt">{{ nameOf(otherId()) || 'TA' }}（TA）</text>
        <view class="us-chips">
          <view
            v-for="(c, i) in THEIR_COLORS"
            :key="c"
            class="us-chip"
            :class="{ 'is-on': S.profile.partnerColor === i }"
            @tap="setColor('partnerColor', i)"
          ><view class="app-dot" :style="{ background: COLORS.them[i][1] }"></view><text>{{ c }}</text></view>
        </view>
      </view>

      <text class="us-sec">外观</text>
      <view class="us-row">
        <AppIcon class="app-ic" name="icon-moon" color="ink" />
        <text>深色模式</text>
        <view class="us-slot">
          <text class="us-auto" :class="{ 'is-on': theme.mode === 'auto' }" @tap="setAuto">跟随系统</text>
          <ThemeToggle :dark="theme.dark" />
        </view>
      </view>
      <text v-if="theme.mode !== 'auto'" class="us-hint" @tap="setAuto">点「跟随系统」可以回到跟着手机的外观走</text>

      <text class="us-sec">和 TA 同步</text>
      <view class="us-row" @tap="accountTap">
        <AppIcon class="app-ic" name="icon-users" color="ink" />
        <text>我的账号</text>
        <text class="us-sm">{{ auth.on ? auth.name : '登录 / 注册' }}</text>
      </view>
      <view class="us-row" @tap="pairTap">
        <AppIcon class="app-ic" name="icon-qr" color="ink" />
        <text>{{ syncTitle }}</text>
        <text class="us-sm">{{ syncSub }}</text>
      </view>

      <text class="us-sec">记录</text>
      <view class="us-row" @tap="doExport">
        <AppIcon class="app-ic" name="icon-link" color="ink" />
        <text>导出备份</text>
        <text class="us-sm">打包成一个文件带走</text>
      </view>
      <view v-if="demo" class="us-row" @tap="clearDemoTap">
        <AppIcon class="app-ic" name="icon-trash" color="ink" />
        <text>清除演示记录</text>
        <text class="us-sm">不影响自己写的</text>
      </view>
      <view class="us-row" @tap="clearAllTap">
        <AppIcon class="app-ic" name="icon-trash" color="ink" />
        <text>清空全部记录</text>
        <text class="us-sm">无法恢复</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import ThemeToggle from './ThemeToggle.vue'
import { ICON } from '../js/icons.js'
import { S, selfId, otherId, nameOf, shortName, colorOf, stats, hasDemo, clearDemo, clearAll, touch, toast } from '../js/store.js'
import { theme, COLORS, MY_COLORS, THEIR_COLORS, RELATIONS, setMode } from '../js/theme.js'
import { auth } from '../js/auth.js'
import { sync } from '../js/sync.js'
import { UI } from '../js/ui.js'
import { keyOf } from '../js/util.js'

export default {
  name: 'UsView',
  components: { AppIcon, ThemeToggle },
  props: { on: Boolean },
  data() {
    return { ICON, S, theme, COLORS, MY_COLORS, THEIR_COLORS, RELATIONS, auth, sync, UI }
  },
  computed: {
    st() { return stats() },
    demo() { return hasDemo() },
    since() {
      const s = S.profile.since || ''
      return s ? (+s.slice(5, 7)) + '月' + (+s.slice(8, 10)) + '日' : ''
    },
    syncTitle() {
      if (!auth.on) return '和 TA 同步'
      if (!auth.paired) return '和 TA 配对'
      return (auth.partner ? auth.partner.nickname : 'TA') + ' · 已配对'
    },
    syncSub() {
      if (!auth.on) return '注册登录后互看记录'
      if (!auth.paired) return '生成邀请码给 TA 绑定'
      if (sync.pend > 0) return '待同步 ' + sync.pend + ' 条'
      if (sync.last > 0) return '已同步'
      return '正在同步…'
    }
  },
  methods: {
    selfId, otherId, nameOf, shortName,
    avStyle(id) {
      const c = colorOf(id)
      return { background: 'linear-gradient(135deg,' + c + ',' + c + '22)' }
    },
    accountTap() {
      UI.sheet = 'account'
    },
    pairTap() {
      if (!auth.on) { toast('先登录，再和 TA 配对'); UI.sheet = 'account'; return }
      UI.sheet = 'pair'
    },
    setRel(r) {
      S.profile.relation = r
      touch('profile')
      toast('关系已改为「' + r + '」')
    },
    setColor(k, i) {
      S.profile[k] = i
      touch('profile')
      toast('专属色已更新')
    },
    setAuto() {
      setMode('auto')
      toast(theme.dark ? '已跟随系统：现在是深色' : '已跟随系统：现在是浅色')
    },
    doExport() {
      const months = {}
      Object.keys(S.months).forEach(function (mk) {
        months[mk] = S.months[mk].filter(function (e) { return !e.demo })
      })
      const txt = JSON.stringify({ app: '两人日记', v: 1, at: new Date().toISOString(), profile: S.profile, days: S.days, months: months })
      const name = '两人日记备份-' + keyOf(new Date()).replace(/-/g, '') + '.json'
      // #ifdef H5
      const blob = new Blob([txt], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      setTimeout(function () { URL.revokeObjectURL(a.href) }, 4000)
      toast('备份已开始下载')
      // #endif
      // #ifdef APP-PLUS
      plus.io.resolveLocalFileSystemURL('_downloads/', function (dir) {
        dir.getFile(name, { create: true }, function (f) {
          f.createWriter(function (w) {
            w.onwrite = function () { toast('备份已保存到 downloads：' + name) }
            w.onerror = function () { toast('没写出来，再试一次') }
            w.write(txt)
          }, function () { toast('没写出来，再试一次') })
        }, function () { toast('没写出来，再试一次') })
      }, function () { toast('没写出来，再试一次') })
      // #endif
    },
    clearDemoTap() {
      uni.showModal({
        title: '清除演示记录？',
        content: '只清除演示用的记录，你自己写的会留下。',
        confirmText: '清除',
        cancelText: '先不清',
        confirmColor: '#D14545',
        success(r) {
          if (!r.confirm) return
          const n = clearDemo()
          toast('已清除 ' + n + ' 条演示记录')
        }
      })
    },
    clearAllTap() {
      uni.showModal({
        title: '清空全部记录？',
        content: '这台手机上的所有记录都会被删除，包括你自己写的，删了找不回来。',
        confirmText: '全部清空',
        cancelText: '先不清',
        confirmColor: '#D14545',
        success(r) {
          if (!r.confirm) return
          clearAll()
          S.viewer = 'me'
          toast('已全部清空')
        }
      })
    }
  }
}
</script>
