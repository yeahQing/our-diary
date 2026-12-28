<!-- Lucian UX/UI Prompt #235 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#235 -->
<!-- 当日详情里的关键记录。原元素是对一篇会议记录按「Summarize」：光线扫过正文、逐句高亮，
     然后正文折起、摘要卡片展开并逐字打出要点。这里接上「某一天的分享」和「关键记录」。
     正式版的设想是由 AI 提炼；这一版还没有接 AI，按规则从当天的分享里挑出几条较长的（可以手动改）。
     原设计稿用逐帧脚本移动光线、用网页动画接口做切换，这里改成样式过渡和定时器，时长不变。 -->
<template>
  <view class="detail" :class="{ 'is-in': open }">
    <view class="dt-top">
      <view class="dt-back" aria-label="返回" @tap="$emit('close')"><AppIcon class="app-ic" name="icon-back" color="ink" /></view>
      <view class="dt-title">
        <text class="dt-t">{{ title }}</text>
        <text class="dt-s">{{ entries.length }} 条分享 · {{ sealText }}</text>
      </view>
      <!-- 天气位：这一版天气还没做，只有演示数据带天气；空着就别渲染，免得剩一个莫名其妙的空圆点 -->
      <text v-if="weather" class="app-wx">{{ weather }}</text>
    </view>

    <scroll-view class="dt-sc" scroll-y>
      <view class="dt-sum">
        <view class="ux u235" :class="{ 'is-sum': isSum, 'is-done': done }">
          <view class="u235-hd">
            <view>
              <text class="u235-t">{{ isToday ? '今日关键记录' : '当天关键记录' }}</text>
              <view class="u235-s">
                <text class="u235-mt">{{ md }} · {{ entries.length }} 条分享</text>
                <text class="u235-rt">{{ rt }}</text>
              </view>
            </view>
            <view v-if="!done" class="u235-go" :class="{ 'is-busy': busy }" @tap="generate">
              <AppIcon name="spark" color="white" />
              <text>生成关键记录</text>
            </view>
            <view v-else class="u235-tg" @tap="toggle"><text>{{ isSum ? '查看原文' : '查看关键记录' }}</text></view>
          </view>

          <view class="u235-bx">
            <view class="app-fold">
              <view>
                <view class="u235-tx">
                  <view class="u235-sw" aria-hidden="true" :class="{ 'is-on': swOn }" :style="{ transform: 'translateY(' + swY + ')' }"></view>
                  <text
                    v-for="(s, i) in sentences"
                    :key="i"
                    class="u235-sent"
                    :class="{ 'is-hl': hl[i] }"
                  ><text class="app-who" :style="{ color: s.me ? 'var(--me)' : 'var(--them)' }">{{ s.name }}</text>{{ s.text }} </text>
                </view>
              </view>
            </view>
            <view class="u235-sm" aria-live="polite">
              <view class="u235-s2">
                <AppIcon name="spark" color="purple" />
                <text>{{ points.length }} 条关键</text>
              </view>
              <view class="u235-ol">
                <view v-for="(t, i) in typed" :key="i" class="u235-li" :class="{ 'u235-cu': i === cu }"><text>{{ t }}</text></view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 关键记录的编辑 -->
      <view class="dt-edit">
        <block v-if="!editingKeys">
          <text class="app-meta app-meta-c">关键记录可以自己写，也可以从当天的分享里提炼；提炼出来的随时能改。</text>
          <view class="app-linkbtn" @tap="startEditKeys"><text>{{ done ? '编辑关键记录' : '自己写关键记录' }}</text></view>
        </block>
        <block v-else>
          <view v-for="(k, i) in draft" :key="i" class="app-field" :class="{ 'is-focus': fi === i }">
            <input
              class="app-field-in"
              v-model="draft[i]"
              :focus="i === focusAt"
              :aria-label="'第 ' + (i + 1) + ' 条关键记录'"
              placeholder="写一条关键记录"
              @focus="fi = i"
              @blur="fi = -1"
            />
          </view>
          <view class="app-row">
            <view class="app-btn" @tap="addDraft"><text>＋ 添加一条</text></view>
            <view class="app-btn is-pri" @tap="saveKeys"><text>完成</text></view>
          </view>
        </block>
      </view>

      <view class="dt-list-h"><text>这一天的全部分享</text></view>
      <view class="dt-list">
        <view v-for="e in entries" :key="e.id" class="dt-item">
          <text class="dt-t">{{ e.hm }}</text>
          <view class="dt-b" :class="{ 'is-me': e.by === me, 'is-voice': e.type === 'voice' }">
            <text class="dt-n">{{ nameOf(e.by) }}</text>
            <block v-if="e.type === 'voice'">
              <text>语音 {{ durText(e) }}</text>
              <text v-if="e.text" class="dt-vs">{{ e.text }}</text>
            </block>
            <block v-else>
              <text class="app-tx">{{ e.text }}</text>
              <PhotoThumbs v-if="e.photos && e.photos.length" class="dt-ph" :photos="e.photos" :eid="e.id" ctx="d" @pick="(i, id) => photo(e, i, id)" />
              <text v-if="e.loc" class="app-loc">📍 {{ e.loc }}</text>
            </block>
          </view>
        </view>
        <text v-if="!entries.length" class="app-note">这一天还没有内容</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import PhotoThumbs from './PhotoThumbs.vue'
import { ICON, SPARK } from '../js/icons.js'
import { S, entriesOf, keysOf, genKeys, setKeys, nameOf, peek, weatherOf, toast } from '../js/store.js'
import { openLB } from '../js/lightbox.js'
import { keyOf, dateOf, dur } from '../js/util.js'

export default {
  name: 'DayDetail',
  components: { AppIcon, PhotoThumbs },
  props: {
    dayKey: { type: String, default: '' },
    open: Boolean
  },
  emits: ['close'],
  data() {
    return {
      ICON, SPARK,
      isSum: false, done: false, busy: false,
      hl: [], typed: [], cu: -1, swOn: false, swY: '0px',
      editingKeys: false, draft: [], fi: -1, focusAt: -1
    }
  },
  computed: {
    me() { return S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId },
    other() { return S.viewer === 'them' ? S.profile.selfId : S.profile.partnerId },
    k() { return this.dayKey || keyOf(new Date()) },
    isToday() { return this.k === keyOf(new Date()) },
    entries() { return entriesOf(this.k) },
    saved() { return keysOf(this.k) },
    points() {
      const s = this.saved
      if (s && s.length) return s
      const g = genKeys(this.k)
      return g.length ? g : ['这一天还没有可提炼的内容']   // 界面占位话，不落库
    },
    sentences() {
      const me = this.me, ks = this.points, out = []
      this.entries.forEach(function (e) {
        if (!e.text) return
        const pre = e.type === 'voice' ? '（语音）' : (e.photos && e.photos.length ? '（照片）' : '')
        out.push({
          me: e.by === me, name: nameOf(e.by), text: pre + e.text,
          key: ks.some(function (k) { return k.indexOf(e.text.slice(0, 6)) >= 0 })
        })
      })
      return out
    },
    title() {
      const d = dateOf(this.k)
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + '日一二三四五六'.charAt(d.getDay())
    },
    md() {
      const d = dateOf(this.k)
      return (d.getMonth() + 1) + '月' + d.getDate() + '日'
    },
    weather() { return weatherOf(this.k) },
    sealText() {
      const a = peek(this.k, this.me).sealed, b = peek(this.k, this.other).sealed
      return a && b ? '两人都已封存' : a ? '我已封存' : b ? 'TA 已封存' : '还在记录'
    },
    rt() { return this.isSum ? this.points.length + ' 条关键' : this.sentences.length + ' 条分享' }
  },
  watch: {
    open(v) {
      if (v) this.reset()
      else this.clearTimers()
    }
  },
  beforeUnmount() {
    this.clearTimers()
  },
  methods: {
    nameOf,
    durText(e) { return dur(e.dur) },
    photo(e, i, id) { openLB(e.photos, i, id) },
    reset() {
      this.clearTimers()
      const s = !!this.saved
      this.isSum = s
      this.done = s
      this.busy = false
      this.hl = []
      this.typed = s ? this.saved.slice() : []
      this.cu = -1
      this.swOn = false
      this.swY = '0px'
      this.editingKeys = false
    },
    clearTimers() {
      ;(this.timers || []).forEach(function (t) { clearTimeout(t) })
      this.timers = []
    },
    later(ms, fn) {
      this.timers = this.timers || []
      this.timers.push(setTimeout(fn, ms))
    },
    /* 生成：光线扫过正文（1700ms），正文折起、摘要展开，然后逐字打出 */
    generate() {
      if (this.busy) return
      const ks = genKeys(this.k)
      if (!ks.length) { toast('这一天还没有可提炼的内容，多写几条再来'); return }
      this.busy = true
      const self = this
      this.later(1700 + 650, function () { self.write(ks) })
      this.later(1700 + 250, function () {
        self.isSum = true
        self.done = true
        self.swOn = false
        self.busy = false
        setKeys(self.k, ks)
      })
      uni.createSelectorQuery().in(this).select('.u235-tx').boundingClientRect().selectAll('.u235-sent').boundingClientRect()
        .exec(function (res) {
          const box = res && res[0], rs = (res && res[1]) || []
          const H = box ? box.height : 200, ms = 1700
          self.sentences.forEach(function (s, i) {
            const r = rs[i]
            if (s.key && r) {
              const at = Math.max(0, ((r.top - box.top + 8) / H) * ms)
              self.later(at, function () { self.hl[i] = true })
            }
          })
          self.swOn = true
          self.swY = '0px'
          setTimeout(function () { self.swY = (H + 46).toFixed(1) + 'px' }, 50)
        })
    },
    /* 逐字打出要点：每个字 22ms，每条之间停 160ms */
    write(L) {
      this.typed = L.map(function () { return '' })
      this.cu = -1
      let i = 0, k = 0
      const self = this
      const step = function () {
        if (i >= L.length) { self.cu = -1; return }
        self.cu = i
        k++
        self.typed[i] = L[i].slice(0, k)
        if (k >= L[i].length) { i++; k = 0; self.later(160, step) }
        else self.later(22, step)
      }
      step()
    },
    toggle() {
      this.isSum = !this.isSum
    },
    startEditKeys() {
      this.draft = (this.saved || ['']).slice()
      this.editingKeys = true
      this.focusAt = -1
      this.$nextTick(() => { this.focusAt = 0 })
    },
    addDraft() {
      this.draft.push('')
      this.focusAt = this.draft.length - 1
    },
    saveKeys() {
      const vals = this.draft.map(function (s) { return String(s || '').trim() }).filter(Boolean)
      // 全清空也算一次明确的保存（把记录清掉），不能一声不吭地当没看见
      setKeys(this.k, vals)
      this.typed = vals.slice()
      this.isSum = true
      this.done = true
      toast(vals.length ? '关键记录已更新' : '关键记录已清空')
      this.editingKeys = false
    }
  }
}
</script>
