<!-- 图标组件：App / 网页用内联 SVG（跟随文字颜色、主题色），小程序不支持 v-html，改用
     scripts/gen-mp-icons.mjs 预生成的 PNG（src/static/icons/）。两边外观一致。 -->
<template>
  <!-- #ifndef MP-WEIXIN -->
  <view class="app-ico" :style="sty" v-html="svg"></view>
  <!-- #endif -->
  <!-- #ifdef MP-WEIXIN -->
  <view class="app-ico" :style="sty"><image class="mp-ico" :src="png" mode="aspectFit" /></view>
  <!-- #endif -->
</template>

<script>
import { ICON, TAB_ICON, ARROW, X12, PLUS, MIC, SEND, TRASH, LOCK, SPARK, X24, T_OK, T_BK, CHEV_L, CHEV_R, SUN, MOON, CLOUD, CHECK16, CHECK34 } from '../js/icons.js'

/* 名字 → SVG 串。名字和生成脚本里的文件名一致（如 icon-lock + -ink.png） */
const LIB = {}
for (const [n, s] of Object.entries(ICON)) LIB['icon-' + n] = s
for (const [n, s] of Object.entries(TAB_ICON)) LIB['tab-' + n] = s
const singles = { arrow: ARROW, x12: X12, plus: PLUS, mic: MIC, send: SEND, trash: TRASH, lock: LOCK, spark: SPARK, x24: X24, t_ok: T_OK, t_bk: T_BK, chev_l: CHEV_L, chev_r: CHEV_R, sun: SUN, moon: MOON, cloud: CLOUD, check16: CHECK16, check34: CHECK34 }
for (const [n, s] of Object.entries(singles)) LIB[n] = s

export default {
  name: 'AppIcon',
  props: {
    name: { type: String, required: true },
    color: { type: String, default: 'ink' },  // 小程序端用：ink | inkLight | accent | mint | white | purple
    size: { type: String, default: '' }       // 想直接指定尺寸时填，如 '20px'
  },
  computed: {
    svg() { return LIB[this.name] || '' },
    png() { return '/static/icons/' + this.name + '-' + this.color + '.png' },
    sty() { return this.size ? { width: this.size, height: this.size } : {} }
  }
}
</script>
