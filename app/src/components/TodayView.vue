/* 今日：顶部的日期和封存状态、当天的分享流、输入区 */
<template>
  <view class="page today" :class="{ 'is-on': on }">
    <view class="app-hd" role="button" aria-label="查看今天的关键记录" @tap="$emit('day')">
      <view class="app-date">
        <view>
          <text class="app-date-sm">{{ ym }}</text>
          <text class="app-date-h1">{{ dn }}日</text>
        </view>
        <text class="app-wx">{{ wx }}</text>
      </view>
      <view class="app-seal" :class="{ 'is-done': sealedMe && sealedThem }" @tap.stop="$emit('seal')">
        <view class="app-seal-ic" v-html="sealedMe ? ICON.lock : ICON.unlock"></view>
        <text class="app-seal-tx">{{ sealText }}</text>
        <view class="app-minis" aria-hidden="true">
          <view class="app-mini me" :class="{ 'is-on': sealedMe }"></view>
          <view class="app-mini them" :class="{ 'is-on': sealedThem }"></view>
        </view>
      </view>
    </view>

    <TodoCard :day-key="todayKey" />

    <view class="stream-wrap">
      <scroll-view class="app-stream" scroll-y :scroll-top="top" :scroll-with-animation="false"
        refresher-enabled :refresher-triggered="refreshing" @refresherrefresh="onRefresh" @scroll="onScroll">
        <EmptyState v-if="!entries.length" @go="focusInput" />
        <view v-else class="app-flow">
          <ChatRow
            v-for="e in entries"
            :key="e.id"
            :e="e"
            :mine="e.by === me"
            :animate="animIds.indexOf(e.id) >= 0"
            ctx="t"
            @edit="startEdit"
            @photo="photo"
          />
        </view>
      </scroll-view>
      <!-- 正在上面看历史时来了新消息：不打扰，给个一键跳底的浮标 -->
      <view v-if="newCount > 0" class="stream-jump" role="button" aria-label="跳到最新消息" @tap="jumpBottom">
        <text class="stream-jump-t">↓ {{ newCount }} 条新消息</text>
      </view>
    </view>

    <Composer
      ref="cmp"
      :edit="editing"
      :day-key="todayKey"
      @send="onSend"
      @cancel-edit="editing = null"
      @mood="$emit('mood')"
      @wx="wxTap"
    />
  </view>
</template>

<script>
import ChatRow from '../components/ChatRow.vue'
import Composer from '../components/Composer.vue'
import EmptyState from '../components/EmptyState.vue'
import TodoCard from '../components/TodoCard.vue'
import { ICON } from '../js/icons.js'
import { S, entriesOf, addEntry, patchEntry, peek, weatherOf, toast } from '../js/store.js'
import { sync, pullNow, clearNotice, flushNow } from '../js/sync.js'
import { openLB } from '../js/lightbox.js'
import { keyOf, WEEK } from '../js/util.js'

function wxIcon(w) {
  return /^晴/.test(w) ? '☀️' : /^多云/.test(w) ? '⛅' : /^阴/.test(w) ? '☁️' : /^小雨/.test(w) ? '🌦️' : /雨/.test(w) ? '🌧️' : /^雾/.test(w) ? '🌫️' : '☁️'
}

export default {
  name: 'TodayView',
  components: { ChatRow, Composer, EmptyState, TodoCard },
  props: { on: Boolean },
  emits: ['seal', 'mood', 'day'],
  data() {
    return { ICON, S, sync, top: 0, newCount: 0, editing: null, animIds: [], now: Date.now(), refreshing: false, sv: null, vh: 0 }
  },
  computed: {
    todayKey() { return keyOf(new Date(this.now)) },
    me() { return S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId },
    other() { return S.viewer === 'them' ? S.profile.selfId : S.profile.partnerId },
    entries() { return entriesOf(this.todayKey) },
    sealedMe() { return peek(this.todayKey, this.me).sealed },
    sealedThem() { return peek(this.todayKey, this.other).sealed },
    sealText() {
      if (this.sealedMe) return this.sealedThem ? '两人都已封存今天' : '我已封存 · TA 还在写'
      return this.sealedThem ? 'TA 已封存 · 我还在写' : '今天还在记录，写完点这里封存'
    },
    ym() {
      const d = new Date(this.now)
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月 · 周' + '日一二三四五六'.charAt(d.getDay())
    },
    dn() { return new Date(this.now).getDate() },
    wx() {
      const w = weatherOf(this.todayKey)
      return w ? wxIcon(w) + ' ' + w : WEEK[new Date(this.now).getDay()]
    }
  },
  watch: {
    'entries.length'(n, o) {
      // 只在本来就快到底部时才跟着滚下去：正在往上翻历史的时候不打扰，
      // 改为记下几条没看，浮标上一键跳底
      if (n > o) {
        if (this.nearBottom()) this.toBottom()
        else this.newCount += (n - o)
      }
    },
    editing() { this.toBottom() },
    on(v) {
      // 切到今天这页：新消息的小红点可以清了；没量过可视高度（挂载时页面藏着）就补量
      if (v) {
        clearNotice()
        if (!this.vh) {
          const self = this
          uni.createSelectorQuery().in(self).select('.app-stream').boundingClientRect()
            .exec(function (res) { if (res && res[0]) self.vh = res[0].height || 0 })
        }
      }
    }
  },
  mounted() {
    // 跨过零点后自动换到新的一天
    this.tick = setInterval(() => {
      const n = Date.now()
      if (keyOf(new Date(n)) !== this.todayKey) this.now = n
    }, 30000)
    const self = this
    uni.createSelectorQuery().in(this).select('.app-stream').boundingClientRect()
      .exec(function (res) {
        if (res && res[0]) self.vh = res[0].height || 0
        // 进来直接落在最新一条上
        self.toBottom()
      })
  },
  beforeUnmount() {
    clearInterval(this.tick)
  },
  methods: {
    focusInput() {
      const c = this.$refs.cmp
      if (c) c.focusInput()
    },
    /* 下拉刷新：把云端的新记录拉下来 */
    async onRefresh() {
      this.refreshing = true
      try { await pullNow() } catch (e) { }
      // pull 失败会把原因记在 sync.err 里（成功时清空）；刷新失败得说一声，不然用户以为拉到最新了
      if (sync.on && sync.err) toast('刷新没成功：' + sync.err)
      setTimeout(() => { this.refreshing = false }, 400)
    },
    onScroll(e) {
      this.sv = e && e.detail ? e.detail : null
      // 自己滚回了底部：浮标上的未读就清掉
      if (this.newCount > 0 && this.nearBottom()) this.newCount = 0
    },
    /* 距离底部不到 160px 就算「在看最新」。
       H5 有 DOM，直接读滚动容器的实时几何最准——注意 uni 的滚动层是嵌套的
       第二层 .uni-scroll-view（第一层只是包装，没有 overflow）；
       App 端没有 DOM，用滚动事件里的 scrollHeight/scrollTop（detail 是全称字段）。 */
    nearBottom() {
      if (typeof document !== 'undefined') {
        const box = document.querySelector('.app-stream .uni-scroll-view .uni-scroll-view')
        if (box) return (box.scrollHeight - box.scrollTop - box.clientHeight) < 160
      }
      if (!this.sv) return true
      return ((this.sv.scrollHeight || 0) - (this.sv.scrollTop || 0) - (this.vh || 0)) < 160
    },
    /* 滚到最新一条：用数字 scroll-top（+=一个大数，uni 会钳到底）。
       别用 scroll-into-view——uni 在内容变化时会重新应用它，把人从历史记录里拽回去。
       自己发消息会连触发两次（watcher + onSend），+= 两次也无妨。 */
    toBottom() {
      this.$nextTick(() => { this.top += 100000 })
    },
    /* 浮标：跳到底部并清掉未读 */
    jumpBottom() {
      this.newCount = 0
      this.toBottom()
    },
    startEdit(e) {
      this.editing = e
    },
    photo(e, i, id) {
      openLB(e.photos, i, id)
    },
    onSend(p) {
      if (p.edit) {
        patchEntry(p.edit.id, { text: p.text })
        this.editing = null
        toast('已修改')
        flushNow()
        return
      }
      const e = addEntry(p)
      this.animIds.push(e.id)
      this.toBottom()   // 自己发的消息一定滚下去看反馈
      flushNow()        // 立刻推上云端（不等防抖），TA 端长轮询挂着，秒级到达
    },
    wxTap() {
      toast('天气和位置这一版还没有做')
    }
  }
}
</script>
