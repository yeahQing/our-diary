/* 一条分享里的照片缩略图。真照片用 image，演示记录里的「照片」是渐变画出来的风景。
   点某一张时把它的页面 id 交给大图组件，大图从这个位置放大。
   对外的事件叫 pick 而不是 tap：uni-app 会把组件上的 @tap 编译成原生点击，收不到 $emit('tap')。 */
<template>
  <view class="app-ph" :class="[list.length === 1 ? 'n1' : 'n2', { 'app-strip dt-ph': strip }]">
    <view
      v-for="(p, i) in list"
      :key="i"
      class="u061-th"
      :class="{ away: LB.away === idOf(i) }"
      :id="idOf(i)"
      aria-label="查看照片"
      @tap.stop="$emit('pick', i, idOf(i))"
    >
      <image v-if="p.src" class="app-img" :src="p.src" mode="aspectFill"></image>
      <!-- #ifndef MP-WEIXIN -->
      <view v-else class="lb-art" v-html="arts[i]"></view>
      <!-- #endif -->
      <!-- #ifdef MP-WEIXIN -->
      <view v-else class="lb-art-mp" :style="{ background: 'linear-gradient(180deg,' + p.g[0] + ' 0%,' + p.g[1] + ' 55%,' + p.g[2] + ' 100%)' }"></view>
      <!-- #endif -->
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { art } from '../js/icons.js'
import { LB } from '../js/lightbox.js'

export default {
  name: 'PhotoThumbs',
  components: { AppIcon },
  props: {
    photos: { type: Array, default: () => [] },
    /* ctx 用来区分同一个页面上不同位置的同一条分享，保证 id 不重复 */
    ctx: { type: String, default: 'x' },
    /* 每条分享自己的编号 */
    eid: { type: String, default: '' },
    strip: Boolean,          // 回忆页的日卡里：一行细条
    max: { type: Number, default: 0 }   // 最多显示几张，0 表示全部
  },
  emits: ['pick'],
  data() {
    return { LB }
  },
  computed: {
    list() {
      return this.max && this.photos.length > this.max ? this.photos.slice(0, this.max) : this.photos
    },
    arts() {
      return this.list.map(function (p) { return p.src ? '' : art(p) })
    }
  },
  methods: {
    idOf(i) {
      return 'ph-' + this.ctx + '-' + this.eid + '-' + i
    }
  }
}
</script>
