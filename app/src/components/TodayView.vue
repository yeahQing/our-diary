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

    <scroll-view class="app-stream" scroll-y :scroll-top="top" :scroll-with-animation="false"
      refresher-enabled :refresher-triggered="refreshing" @refresherrefresh="onRefresh">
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
import { ICON } from '../js/icons.js'
import { S, entriesOf, addEntry, patchEntry, peek, weatherOf, toast } from '../js/store.js'
import { sync, pullNow, clearNotice } from '../js/sync.js'
import { openLB } from '../js/lightbox.js'
import { keyOf, WEEK } from '../js/util.js'

function wxIcon(w) {
  return /^晴/.test(w) ? '☀️' : /^多云/.test(w) ? '⛅' : /^阴/.test(w) ? '☁️' : /^小雨/.test(w) ? '🌦️' : /雨/.test(w) ? '🌧️' : /^雾/.test(w) ? '🌫️' : '☁️'
}

export default {
  name: 'TodayView',
  components: { ChatRow, Composer, EmptyState },
  props: { on: Boolean },
  emits: ['seal', 'mood', 'day'],
  data() {
    return { ICON, S, sync, top: 0, editing: null, animIds: [], now: Date.now(), refreshing: false }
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
    'entries.length'() { this.toBottom() },
    editing() { this.toBottom() },
    on(v) {
      // 切到今天这页：新消息的小红点可以清了
      if (v) clearNotice()
    }
  },
  mounted() {
    // 跨过零点后自动换到新的一天
    this.tick = setInterval(() => {
      const n = Date.now()
      if (keyOf(new Date(n)) !== this.todayKey) this.now = n
    }, 30000)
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
      setTimeout(() => { this.refreshing = false }, 400)
    },
    toBottom() {
      this.$nextTick(() => { this.top += 100000 })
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
        return
      }
      const e = addEntry(p)
      this.animIds.push(e.id)
    },
    wxTap() {
      toast('天气和位置这一版还没有做')
    }
  }
}
</script>
