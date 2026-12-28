/* 我们：两个人用得到的设置——关系、专属色、外观、和 TA 同步、备份 */
<template>
  <view class="page us" :class="{ 'is-on': on }">
    <scroll-view class="us-wrap" scroll-y>
      <view class="us-hd">
        <text class="us-h1">我们</text>
        <text class="us-sub">两个人的空间，只有你们能看到</text>
      </view>

      <view class="us-pair">
        <view class="us-person" role="button" aria-label="编辑我的头像和专属色" @tap="openProfile">
          <view class="us-big" :style="avStyle(selfId())">
            <!-- #ifndef MP-WEIXIN -->
            <view v-if="meFace" class="us-big-face" v-html="meFace"></view>
            <!-- #endif -->
            <text v-show="!meFace">{{ shortName(selfId()) }}</text>
          </view>
          <text class="us-pn">{{ nameOf(selfId()) || '我' }}</text>
          <text class="us-pt">我 · 点头像换装扮</text>
        </view>
        <view class="us-person" role="button" :aria-label="auth.paired ? '查看 TA 的资料' : '和 TA 配对'" @tap="taTap">
          <!-- 没配对：这里是个空位，显示加号，点击进配对流程 -->
          <view v-if="!auth.paired" class="us-big is-empty">
            <AppIcon class="us-plus" name="plus" color="ink" />
          </view>
          <!-- 已配对：TA 的头像/名字由 TA 自己设置，同步过来 -->
          <view v-else class="us-big" :style="avStyle(otherId())">
            <!-- #ifndef MP-WEIXIN -->
            <view v-if="themFace" class="us-big-face" v-html="themFace"></view>
            <!-- #endif -->
            <text v-show="!themFace">{{ shortName(otherId()) }}</text>
          </view>
          <text class="us-pn">{{ auth.paired ? (nameOf(otherId()) || 'TA') : 'TA' }}</text>
          <text class="us-pt">{{ auth.paired ? 'TA · 由 TA 设置' : '点击配对' }}</text>
        </view>
      </view>
      <text class="us-metaline">{{ relationLine }}</text>

      <!-- 关系修改待确认：TA 提议时我来同意/拒绝；我自己提的只显示等待状态 -->
      <view v-if="S.profile.relationPending" class="us-pending">
        <text class="us-pending-t">{{ relPendingByMe ? '你提议把关系改为「' + S.profile.relationPending + '」，等 TA 同意' : 'TA 提议把关系改为「' + S.profile.relationPending + '」' }}</text>
        <view v-if="!relPendingByMe" class="us-pending-btns">
          <view class="app-btn is-pri us-pending-btn" @tap="relReply(true)"><text>同意</text></view>
          <view class="app-btn us-pending-btn" @tap="relReply(false)"><text>不同意</text></view>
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
      <view class="us-row" @tap="backupTap">
        <AppIcon class="app-ic" name="icon-link" color="ink" />
        <text>备份与恢复</text>
        <text class="us-sm">生成链接，粘贴即可恢复</text>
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
import { S, selfId, otherId, nameOf, shortName, colorOf, avatarOf, stats, clearAll, toast, touch } from '../js/store.js'
import { theme, setMode } from '../js/theme.js'
import { avatarArt } from '../js/avatars.js'
import { auth } from '../js/auth.js'
import { sync, pullNow } from '../js/sync.js'
import { UI } from '../js/ui.js'
import { replyRelation } from '../js/auth.js'

export default {
  name: 'UsView',
  components: { AppIcon, ThemeToggle },
  props: { on: Boolean },
  data() {
    return { ICON, S, theme, auth, sync, UI, busyRel: false }
  },
  computed: {
    /* 头部两个大头像的 SVG（模板里不能直接用 import 进来的 avatarOf，得走 computed） */
    meFace() { return avatarArt(avatarOf(selfId())) },
    themFace() { return avatarArt(avatarOf(otherId())) },
    st() { return stats() },
    since() {
      const s = S.profile.since || ''
      return s ? (+s.slice(5, 7)) + '月' + (+s.slice(8, 10)) + '日' : ''
    },
    relationLine() {
      return S.profile.relation + ' · ' + this.since + ' 开始 · 已记录 ' + this.st.days + ' 天'
    },
    /* 待确认的关系修改：不是我提的就是 TA 提的 */
    relPendingByMe() {
      return !!S.profile.relationPending && S.profile.relationBy === auth.uid
    },
    syncTitle() {
      if (!auth.on) return '和 TA 同步'
      if (!auth.paired) return '和 TA 配对'
      return (S.profile.partnerName || (auth.partner && auth.partner.nickname) || 'TA') + ' · 已配对'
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
    /* 头像 SVG（v-html 用） */
    face(id) { return avatarArt(id) },
    /* 点自己的头像：弹出「我的资料」（头像/专属色/关系都在里面编辑） */
    openProfile() {
      UI.sheet = 'profile'
    },
    /* 没配对 → 进配对流程（生成二维码给 TA 扫 / 输 TA 的邀请码）；
       已配对 → 看 TA 的名片（资料由 TA 在自己手机上设置） */
    taTap() {
      UI.sheet = auth.paired ? 'partner' : 'pair'
    },
    /* 同意 / 不同意 TA 的关系提议；结果下一次 pull 会带到 TA 那边 */
    async relReply(accept) {
      if (this.busyRel) return
      this.busyRel = true
      try {
        const d = await replyRelation(accept)
        const changed = S.profile.relation !== d.relation
        S.profile.relation = d.relation
        S.profile.relationPending = ''
        S.profile.relationBy = ''
        touch('profile')
        toast(d.accepted ? '已同意，你们的关系现在是「' + d.relation + '」' : '已拒绝，关系保持「' + d.relation + '」')
        if (changed) touch('profile')
      } catch (e) {
        // 提议已经被处理过（TA 先点了，或在另一台设备上点了）：不算失败，
        // 收掉本机过期横幅、拉一次最新状态对齐
        if (e && e.code === 'NO_PENDING') {
          S.profile.relationPending = ''
          S.profile.relationBy = ''
          touch('profile')
          pullNow().catch(function () { })
          toast('这个提议已经处理过了')
        } else {
          toast((e && e.msg) || '没处理成功，稍后再试')
        }
      } finally {
        this.busyRel = false
      }
    },
    setAuto() {
      setMode('auto')
      toast(theme.dark ? '已跟随系统：现在是深色' : '已跟随系统：现在是浅色')
    },
    /* 备份与恢复：进「备份与恢复」弹层 */
    backupTap() {
      UI.sheet = 'backup'
    },
    /* 清空全部记录：进应用风格的危险确认弹层 */
    clearAllTap() {
      // 「以 TA 身份查看」下绝不能清空：这批删除会被推上云端，把两个人真实的记录全删掉
      if (S.viewer === 'them') { toast('正在以 TA 的身份查看，切回自己后再操作'); return }
      UI.sheet = 'clear'
    }
  }
}
</script>
