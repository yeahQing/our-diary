<!-- Lucian UX/UI Prompt #271 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#271 -->
<!-- 回忆时间轴。原元素是产品更新日志：竖向时间线 + 顶部筛选标签，标签的高亮胶囊滑过去，
     不匹配的条目折起、其余合拢。这里把每个条目换成「一天的日卡」，并加了月份分隔和搜索。
     原设计稿的标题浮在滚动区上面，靠脚本量出高度来留白；这里标题和滚动区上下排布，不需要量。 -->
<template>
  <view class="page mem" :class="{ 'is-on': on }">
    <view class="ux u271 app-mem">
      <view class="u271-hd">
        <text class="u271-h3">回忆</text>
        <text class="u271-p">已经一起记录了 {{ days.length }} 天 · {{ total }} 条分享</text>

        <view class="u271-cs" role="radiogroup" aria-label="筛选">
          <view class="u271-pl" aria-hidden="true" :style="pill"></view>
          <view
            v-for="(c, i) in chips"
            :key="c.key"
            class="u271-ch"
            :class="{ 'is-on': i === cur }"
            role="radio"
            :aria-checked="i === cur ? 'true' : 'false'"
            @tap="pick(i)"
          >
            <text>{{ c.label }}</text><text class="u271-n">{{ counts[i] }}</text>
          </view>
        </view>

        <view class="app-tools">
          <view class="app-search" :class="{ 'is-focus': sf }">
            <AppIcon class="app-ic" name="icon-search" color="ink" />
            <input
              class="app-search-in"
              v-model="q"
              placeholder="搜索回忆…"
              aria-label="搜索回忆"
              confirm-type="search"
              @input="onInput"
              @focus="sf = true"
              @blur="sf = false"
            />
          </view>
          <view class="app-cal" aria-label="按月回溯" @tap="$emit('calendar')"><AppIcon class="app-ic" name="icon-cal" color="ink" /></view>
        </view>
        <text class="app-count" role="status">{{ countText }}</text>
      </view>

      <scroll-view class="u271-sc" scroll-y :scroll-into-view="into">
        <view class="u271-tl">
          <template v-for="r in rows" :key="r.key">
            <!-- 月份分隔 -->
            <view v-if="r.month" class="app-month" :class="{ 'is-off': !mOn[r.mkey] }">
              <view>
                <view class="app-month-h">
                  <text>{{ r.label }}</text>
                  <text class="app-month-n">{{ r.count }} 天</text>
                </view>
              </view>
            </view>

            <!-- 一天的日卡 -->
            <view
              v-else
              class="u271-en app-day"
              :class="{ 'is-off': !vis(r), 'is-hit': hit === r.key0 }"
              :id="'row-' + r.key0"
              role="button"
              @tap="open(r)"
            >
              <view>
                <view class="u271-in" :style="{ '--c': r.backfill ? 'var(--ux-warn)' : 'var(--ux-accent)' }">
                  <view class="u271-dt" :class="{ 'is-new': r.isToday }"></view>
                  <view class="u271-mt">
                    <text class="u271-b">{{ r.d }}日</text>
                    <text>· {{ r.week }} · {{ r.moods }}</text>
                    <text v-if="r.tag" class="u271-tg">{{ r.tag }}</text>
                    <text v-if="r.isToday" class="u271-nw">今天</text>
                  </view>
                  <text class="u271-h4">{{ r.head }}</text>
                  <view v-if="r.pts.length > 1" class="app-ks">
                    <text v-for="k in r.pts.slice(1)" :key="k" class="app-ks-li">{{ k }}</text>
                  </view>
                  <text v-for="k in r.quotes" :key="k" class="app-quote">{{ k }}</text>
                  <PhotoThumbs
                    v-if="r.photos.length"
                    :photos="r.photos"
                    :eid="r.key0"
                    ctx="m"
                    strip
                    :max="4"
                    @pick="(i, id) => photo(r, i, id)"
                  />
                  <text class="app-meta">{{ r.n }} 条分享{{ r.weather ? ' · ' + r.weather : '' }}</text>
                </view>
              </view>
            </view>
          </template>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import PhotoThumbs from './PhotoThumbs.vue'
import { ICON } from '../js/icons.js'
import { S, dayList, entriesOf, photosOf, peek, stats, toast } from '../js/store.js'
import { MOOD_EMOJI } from '../js/moods.js'
import { UI, openDay, JUMP } from '../js/ui.js'
import { openLB } from '../js/lightbox.js'
import { keyOf } from '../js/util.js'

const CHIPS = [
  { key: 'all', label: '全部' },
  { key: 'ph', label: '有照片' },
  { key: 'vc', label: '有语音' },
  { key: 'bf', label: '补记' }
]

export default {
  name: 'MemoriesView',
  components: { AppIcon, PhotoThumbs },
  props: { on: Boolean },
  emits: ['calendar'],
  data() {
    return { ICON, S, cur: 0, q: '', qq: '', sf: false, into: '', hit: '', timer: 0 }
  },
  computed: {
    today() { return keyOf(new Date()) },
    me() { return S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId },
    other() { return S.viewer === 'them' ? S.profile.selfId : S.profile.partnerId },
    chips() { return CHIPS },
    /* 有记录的日子，从近到远；每一行要用的内容在这里一次算好 */
    rows() {
      const me = this.me, other = this.other, today = this.today
      const list = dayList().slice().reverse()
      const out = []
      let mk = ''
      list.forEach(function (d) {
        const m = d.key.slice(0, 7)
        if (m !== mk) { mk = m; out.push({ key: 'm' + m, month: true, mkey: m, label: (+m.slice(0, 4)) + '年' + (+m.slice(5)) + '月', count: 0 }) }
        const key = d.key, day = S.days[key] || {}
        const keys = (day.keys || [])
        const entries = entriesOf(key)
        const photos = photosOf(key)
        const r = {
          key: 'd' + key, key0: key, mkey: m, month: false,
          d: d.d, week: d.week, isToday: key === today, backfill: !!day.backfill, weather: day.weather || '',
          keys,
          pts: keys.filter(function (k) { return k.charAt(0) !== '「' }),
          quotes: keys.filter(function (k) { return k.charAt(0) === '「' }),
          photos,
          n: entries.length,
          ph: photos.length > 0, bf: !!day.backfill,
          vc: entries.some(function (e) { return e.type === 'voice' }),
          moods: MOOD_EMOJI[peek(key, me).mood || 3] + '' + MOOD_EMOJI[peek(key, other).mood || 3],
          // 过去的日子不一定真封存过（可能根本没人点过封存），没封存就别标「已封存」
          tag: key === today
            ? (peek(key, me).sealed && peek(key, other).sealed ? '已封存' : '记录中')
            : (day.backfill ? '补记' : '')
        }
        r.head = r.pts[0] || keys[0] || '还没有生成关键记录'
        r.hay = (entries.map(function (e) { return e.text || '' }).concat(keys).join('\n') + '\n' + (d.m + '月' + d.d + '日')).toLowerCase()
        out.push(r)
      })
      const byM = {}
      out.forEach(function (r) { if (!r.month) byM[r.mkey] = (byM[r.mkey] || 0) + 1 })
      out.forEach(function (r) { if (r.month) r.count = byM[r.mkey] || 0 })
      return out
    },
    days() { return this.rows.filter(function (r) { return !r.month }) },
    counts() {
      const n = this.days.length
      return [n, this.days.filter(r => r.ph).length, this.days.filter(r => r.vc).length, this.days.filter(r => r.backfill).length]
    },
    total() { return this.days.reduce(function (s, r) { return s + r.n }, 0) },
    visible() { return this.days.filter((r) => this.vis(r)) },
    mOn() {
      const m = {}
      this.visible.forEach(function (r) { m[r.mkey] = true })
      return m
    },
    pill() { return { transform: 'translateX(calc(' + (this.cur * 100) + '% + ' + (this.cur * 2) + 'px))' } },
    countText() {
      const n = this.visible.length, all = this.days.length
      if (n === all) return '共 ' + n + ' 天的记录'
      return n ? '找到 ' + n + ' 天' : '没有找到这一天的记录'
    }
  },
  watch: {
    'JUMP.n'() { this.jump(JUMP.key) }
  },
  methods: {
    /* 这一行在当前的筛选和搜索下显不显示 */
    vis(r) {
      const c = CHIPS[this.cur], q = this.qq
      if (c.key !== 'all' && !r[c.key]) return false
      return !(q && r.hay.indexOf(q) < 0)
    },
    pick(i) { this.cur = i },
    onInput() {
      clearTimeout(this.timer)
      const self = this
      this.timer = setTimeout(function () { self.qq = self.q.trim().toLowerCase() }, 120)
    },
    open(r) { openDay(r.key0) },
    photo(r, i, id) { openLB(r.photos, i, id) },
    /* 日历里点了某一天：回到「全部」、清空搜索，滚到那一天并短暂高亮 */
    jump(key) {
      const self = this
      this.q = ''
      this.qq = ''
      this.cur = 0
      this.$nextTick(function () {
        if (!self.days.some(function (r) { return r.key0 === key })) { toast('那一天没有记录'); return }
        self.into = ''
        self.$nextTick(function () { self.into = 'row-' + key })
        self.hit = key
        clearTimeout(self.ht)
        self.ht = setTimeout(function () { self.hit = '' }, 1600)
      })
    }
  }
}
</script>
