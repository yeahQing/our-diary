<!-- Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078 -->
<!-- 记录流里的一条分享。原元素是右滑对方的消息来回复，这里改成左滑自己的分享来编辑。
     原元素用指针事件（pointer）监听滑动，uni-app 的页面里统一用触摸事件；电脑上试用网页版时由鼠标事件转换。 -->
<template>
    <view
      class="u078-m"
      :class="{ me: mine, in: animate, drag: drag, 'app-late': e.late }"
      :style="rowStyle"
    >
      <!-- 发送者的小头像（设计稿里没有，加了方便一眼认人）；选了内置头像就画头像，没选显示名字首字 -->
      <view class="app-av" aria-hidden="true" :style="{ background: 'linear-gradient(135deg,' + avColor + ',' + avColor + '22)' }">
        <!-- #ifndef MP-WEIXIN -->
        <view v-if="avFace" class="app-av-face" v-html="avFace"></view>
        <!-- #endif -->
        <text v-show="!avFace">{{ avName }}</text>
      </view>

      <AppIcon v-if="mine" class="u078-rep" :class="{ full: full }" aria-hidden="true" name="arrow" color="ink" />

    <!-- 文字 -->
    <view
      v-if="e.type === 'text'"
      ref="bub"
      class="u078-bub"
      @touchstart="ts"
      @touchmove="tm"
      @touchend="te"
      @touchcancel="te"
    >
      <text class="app-tx">{{ e.text }}</text>
      <text v-if="e.loc" class="app-loc">📍 {{ e.loc }}</text>
    </view>

    <!-- 照片 -->
    <view
      v-else-if="e.photos && e.photos.length"
      ref="bub"
      class="u078-bub is-photo"
      @touchstart="ts"
      @touchmove="tm"
      @touchend="te"
      @touchcancel="te"
    >
      <PhotoThumbs :photos="e.photos" :eid="e.id" :ctx="ctx" @pick="photo" />
      <text v-if="e.text" class="app-cap">{{ e.text }}</text>
    </view>

    <!-- 语音。播放中三角换成两根暂停条（原元素只播波形，没有暂停的画法，这是补的） -->
    <view v-else class="u078-bub u333-vm" :class="{ 'is-play': PLAY.id === e.id }" @tap="play">
      <view class="u333-tri" aria-hidden="true"></view>
      <view class="u333-pause" aria-hidden="true"><view class="b"></view><view class="b"></view></view>
      <view class="w" aria-hidden="true">
        <view v-for="(h, i) in barsList" :key="i" class="b" :style="{ height: h + 'px' }"></view>
      </view>
      <text>{{ timeText }}</text>
      <text v-if="e.text" class="app-vt">{{ e.text }}</text>
    </view>

    <text class="app-time">{{ e.hm }}</text>

    <!-- 电脑上鼠标悬停时出现的编辑按钮；手机上没有悬停，靠左滑 -->
    <AppIcon v-if="mine && !isTouch" class="u078-rb" aria-label="编辑这条分享" name="arrow" color="ink" @tap="$emit('edit', e)" />
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import PhotoThumbs from './PhotoThumbs.vue'
import { ARROW } from '../js/icons.js'
import { PLAY, togglePlay } from '../js/audio.js'
import { S, shortName, colorOf, avatarOf } from '../js/store.js'
import { avatarArt } from '../js/avatars.js'
import { dur } from '../js/util.js'
import { bindMouse } from '../js/touch.js'

function seedBars(id, n) {
  let s = 0
  const out = []
  for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 9973
  for (let i = 0; i < n; i++) { s = (s * 77 + 13) % 9973; out.push(0.25 + (s % 100) / 100 * 0.75) }
  return out
}

export default {
  name: 'ChatRow',
  components: { AppIcon, PhotoThumbs },
  props: {
    e: { type: Object, required: true },
    mine: Boolean,
    animate: Boolean,
    ctx: { type: String, default: 't' }
  },
  emits: ['edit', 'photo'],
  data() {
    return { ARROW, PLAY, dx: 0, d: 0, full: false, drag: false, isTouch: true }
  },
  computed: {
    rowStyle() {
      return { '--dx': (-this.d).toFixed(1) + 'px', '--ro': Math.min(1, this.dx / 60).toFixed(2) }
    },
    barsList() {
      // 录音时存的是像素高度（3~26）；演示数据没有存波形，用 id 生成 0~1 的比例。
      // 条数太多时均匀抽到最多 24 根，语音条不会长过一行的合理宽度。
      const b = this.e.bars && this.e.bars.length ? this.e.bars : seedBars(this.e.id, 18)
      const px = !!this.e.bars
      const MAXN = 24
      let src = b
      if (b.length > MAXN) {
        src = []
        for (let i = 0; i < MAXN; i++) src.push(b[Math.round(i * (b.length - 1) / (MAXN - 1))])
      }
      return src.map(function (v) { return Math.max(3, Math.min(26, px ? v : v * 20)) })
    },
    durText() { return dur(this.e.dur) },
    /* 播放中显示还剩几秒（倒计时），没在播显示总时长 */
    timeText() { return PLAY.id === this.e.id && PLAY.left > 0 ? dur(PLAY.left) : this.durText },
    avName() { return shortName(this.e.by) || '?' },
    avColor() { return colorOf(this.e.by) },
    avFace() {
      // #ifdef MP-WEIXIN
      return ''   // 小程序端暂不画头像，回退首字
      // #endif
      return avatarArt(avatarOf(this.e.by))
    },
  },
  created() {
    this.down = false
    this.sx = 0
  },
  mounted() {
    // #ifdef H5
    this.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0)
    // #endif
    bindMouse(this, 'bub', {
      filter: (t) => !!(t && t.closest && t.closest('.u061-th')),
      down: (p) => this.begin(p.x),
      move: (p) => this.move(p.x),
      up: () => this.end()
    })
  },
  methods: {
    photo(i, id) {
      this.$emit('photo', this.e, i, id)
    },
    play() {
      togglePlay(this.e)
    },
    /* 左滑自己的分享：滑过 60px 松手进入编辑 */
    begin(x) {
      if (!this.mine) return
      this.down = true
      this.sx = x
      this.dx = 0
    },
    move(x) {
      if (!this.down) return
      this.drag = true
      this.dx = Math.max(0, this.sx - x)
      this.d = this.dx > 60 ? 60 + (this.dx - 60) * 0.3 : this.dx
      this.full = this.dx >= 60
    },
    end() {
      if (!this.down) return
      this.down = false
      const fire = this.dx >= 60
      this.drag = false
      this.dx = 0
      this.d = 0
      this.full = false
      if (fire) this.$emit('edit', this.e)
    },
    ts(e) { if (e.touches && e.touches[0]) this.begin(e.touches[0].clientX) },
    tm(e) { if (e.touches && e.touches[0]) this.move(e.touches[0].clientX) },
    te() { this.end() }
  }
}
</script>
