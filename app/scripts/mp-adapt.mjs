/* 小程序适配：批量把组件里的 v-html 图标换成 AppIcon，并补上小程序分支 */
import { readFileSync, writeFileSync } from 'node:fs'

function rep(file, pairs) {
  let s = readFileSync(file, 'utf8')
  const missing = []
  for (const [o, x] of pairs) {
    if (s.indexOf(o) < 0) { missing.push(o.slice(0, 70)); continue }
    s = s.split(o).join(x)
  }
  // 引入并注册 AppIcon（已引入的跳过）
  if (s.indexOf("import AppIcon") < 0) {
    s = s.replace(/(<script>\n)/, '$1import AppIcon from \'./AppIcon.vue\'\n')
  }
  if (s.indexOf('components: {') >= 0) {
    s = s.replace('components: {', 'components: { AppIcon,')
  } else {
    s = s.replace(/(export default \{\n  name: '[^']+',)/, '$1\n  components: { AppIcon },')
  }
  writeFileSync(file, s)
  console.log((missing.length ? '✗ ' : '✓ ') + file + (missing.length ? ' 缺: ' + missing.join(' | ') : ''))
}

/* ---------- 简单图标：v-html → AppIcon ---------- */
rep('src/components/Sheet.vue', [
  ['<view class="sheet-x" aria-label="关闭" @tap="close" v-html="ICON.x"></view>', '<AppIcon class="sheet-x" name="icon-x" color="ink" aria-label="关闭" @tap="close" />']
])
rep('src/components/SealSheet.vue', [
  ['<view class="sv" v-html="LOCK"></view>', '<AppIcon class="sv" name="icon-lock" :color="sealed ? \'mint\' : \'ink\'" />']
])
rep('src/components/CalendarSheet.vue', [
  ['<view class="u431-nav" :class="{ \'is-off\': !canPrev }" aria-label="上个月" v-html="CHEV_L" @tap="shift(-1)"></view>', '<view class="u431-nav" :class="{ \'is-off\': !canPrev }" aria-label="上个月" @tap="shift(-1)"><AppIcon name="chev_l" color="ink" size="16px" /></view>'],
  ['<view class="u431-nav" :class="{ \'is-off\': !canNext }" aria-label="下个月" v-html="CHEV_R" @tap="shift(1)"></view>', '<view class="u431-nav" :class="{ \'is-off\': !canNext }" aria-label="下个月" @tap="shift(1)"><AppIcon name="chev_r" color="ink" size="16px" /></view>']
])
rep('src/components/DayDetail.vue', [
  ['<view class="dt-back" aria-label="返回" @tap="$emit(\'close\')"><view class="app-ic" v-html="ICON.back"></view></view>', '<view class="dt-back" aria-label="返回" @tap="$emit(\'close\')"><AppIcon class="app-ic" name="icon-back" color="ink" /></view>'],
  ['<view class="sv" v-html="SPARK"></view>\n              <text>生成关键记录</text>', '<AppIcon name="spark" color="white" />\n              <text>生成关键记录</text>'],
  ['<view class="sv" v-html="SPARK"></view>\n                <text>{{ points.length }} 条关键</text>', '<AppIcon name="spark" color="purple" />\n                <text>{{ points.length }} 条关键</text>']
])
rep('src/components/MemoriesView.vue', [
  ['<view class="app-ic" v-html="ICON.search"></view>', '<AppIcon class="app-ic" name="icon-search" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.cal"></view>', '<AppIcon class="app-ic" name="icon-cal" color="ink" />']
])
rep('src/components/ChatRow.vue', [
  ['<view v-if="mine" class="u078-rep" :class="{ full: full }" aria-hidden="true" v-html="ARROW"></view>', '<AppIcon v-if="mine" class="u078-rep" :class="{ full: full }" aria-hidden="true" name="arrow" color="ink" />'],
  ['<view v-if="mine && !isTouch" class="u078-rb" aria-label="编辑这条分享" v-html="ARROW" @tap="$emit(\'edit\', e)"></view>', '<AppIcon v-if="mine && !isTouch" class="u078-rb" aria-label="编辑这条分享" name="arrow" color="ink" @tap="$emit(\'edit\', e)" />']
])
rep('src/components/Composer.vue', [
  ['<view class="sv" v-html="CLOUD"></view>', '<AppIcon class="sv" name="cloud" color="mint" />'],
  ['<view class="u078-rx" aria-label="取消编辑" v-html="X12" @tap="cancelEdit"></view>', '<AppIcon class="u078-rx" name="x12" color="ink" aria-label="取消编辑" @tap="cancelEdit" />'],
  ['<view class="cmp-pick-x" aria-label="移除这张照片" v-html="X12" @tap="rmPick(k)"></view>', '<AppIcon class="cmp-pick-x" name="x12" color="white" aria-label="移除这张照片" @tap="rmPick(k)" />'],
  ['<view class="u333-trash" aria-hidden="true" v-html="TRASH"></view>', '<AppIcon class="u333-trash" name="trash" color="accent" />'],
  ['<view class="cmp-add" aria-label="添加照片" v-html="PLUS" @tap="addPhoto" @longpress="devPhoto"></view>', '<AppIcon class="cmp-add" name="plus" color="ink" aria-label="添加照片" @tap="addPhoto" @longpress="devPhoto" />'],
  ['        v-html="MIC + SEND"\n        @touchstart="micDown"', '        @touchstart="micDown"'],
  ['      <view\n        ref="mic"\n        class="u078-send u333-mic"\n        :class="{ go: go, \'is-bump\': bumping }"\n        :aria-label="go ? \'发送\' : \'按住说话\'"\n        @touchstart="micDown"', '      <view\n        ref="mic"\n        class="u078-send u333-mic"\n        :class="{ go: go, \'is-bump\': bumping }"\n        :aria-label="go ? \'发送\' : \'按住说话\'"\n        @touchstart="micDown"'],
  ['        @tap="micTap"\n      ></view>', '        @tap="micTap"\n      >\n        <AppIcon v-if="!go" class="mic" name="mic" color="ink" size="20px" />\n        <AppIcon v-if="go" class="send" name="send" color="ink" size="20px" />\n      </view>']
])
rep('src/components/UsView.vue', [
  ['<view class="app-ic" v-html="ICON.moon"></view>', '<AppIcon class="app-ic" name="icon-moon" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.qr"></view>', '<AppIcon class="app-ic" name="icon-qr" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.users"></view>', '<AppIcon class="app-ic" name="icon-users" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.info"></view>', '<AppIcon class="app-ic" name="icon-info" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.link"></view>', '<AppIcon class="app-ic" name="icon-link" color="ink" />'],
  ['<view class="app-ic" v-html="ICON.trash"></view>', '<AppIcon class="app-ic" name="icon-trash" color="ink" />']
])
rep('src/components/Onboarding.vue', [
  ['<view class="sv" v-html="CHECK16"></view>', '<AppIcon class="sv" name="check16" color="white" />'],
  ['<view class="u042-big" :class="{ \'is-on\': on }"><view class="sv" v-html="CHECK34"></view></view>', '<view class="u042-big" :class="{ \'is-on\': on }"><AppIcon class="sv" name="check34" color="white" /></view>']
])
rep('src/components/EmptyState.vue', [
  ['<view class="sv" v-html="PLUS"></view>', '<AppIcon class="sv" name="plus" color="white" />']
])
rep('src/components/Lightbox.vue', [
  ['<view class="u061-x" aria-label="关闭" v-html="X24" @tap.stop="close" @touchstart.stop></view>', '<AppIcon class="u061-x" name="x24" color="white" aria-label="关闭" @tap.stop="close" @touchstart.stop />']
])
rep('src/components/PhotoThumbs.vue', [
  ['<image v-if="p.src" class="app-img" :src="p.src" mode="aspectFill"></image>\n      <view v-else class="lb-art" v-html="arts[i]"></view>', '<image v-if="p.src" class="app-img" :src="p.src" mode="aspectFill"></image>\n      <!-- #ifndef MP-WEIXIN -->\n      <view v-else class="lb-art" v-html="arts[i]"></view>\n      <!-- #endif -->\n      <!-- #ifdef MP-WEIXIN -->\n      <view v-else class="lb-art-mp" :style="{ background: \'linear-gradient(180deg,\' + p.g[0] + \' 0%,\' + p.g[1] + \' 55%,\' + p.g[2] + \' 100%)\' }"></view>\n      <!-- #endif -->']
])
rep('src/components/Lightbox.vue', [
  ['<view v-else class="lb-art" v-html="artHtml"></view>', '<!-- #ifndef MP-WEIXIN -->\n          <view v-else class="lb-art" v-html="artHtml"></view>\n          <!-- #endif -->\n          <!-- #ifdef MP-WEIXIN -->\n          <view v-else class="lb-art-mp" :style="{ background: \'linear-gradient(180deg,\' + (p.g ? p.g[0] : \'#333\') + \' 0%,\' + (p.g ? p.g[1] : \'#555\') + \' 55%,\' + (p.g ? p.g[2] : \'#222\') + \' 100%)\' }"></view>\n          <!-- #endif -->']
])
rep('src/components/Composer.vue', [
  ['<view v-else class="lb-art" v-html="p.html"></view>', '<!-- #ifndef MP-WEIXIN -->\n          <view v-else class="lb-art" v-html="p.html"></view>\n          <!-- #endif -->\n          <!-- #ifdef MP-WEIXIN -->\n          <view v-else class="lb-art-mp" :style="{ background: \'linear-gradient(180deg,\' + p.g[0] + \' 0%,\' + p.g[1] + \' 55%,\' + p.g[2] + \' 100%)\' }"></view>\n          <!-- #endif -->']
])
console.log('---- 完成')
