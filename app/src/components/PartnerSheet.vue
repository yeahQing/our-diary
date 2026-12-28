<!-- TA 的资料：点「我们」页对方那块头像弹出来。这里只是名片——
     TA 的头像/颜色/昵称都由 TA 在自己手机上设置，配对后自动同步过来；本机不能改。 -->
<template>
  <view class="psf">
    <view class="psf-card">
      <view class="psf-av" :style="avStyle">
        <!-- #ifndef MP-WEIXIN -->
        <view v-if="face" class="psf-av-face" v-html="face"></view>
        <!-- #endif -->
        <text v-show="!face" class="psf-av-tx">{{ shortName(otherId()) }}</text>
      </view>
      <text class="psf-name">{{ nameOf(otherId()) || 'TA' }}</text>
      <view class="psf-meta">
        <view class="app-dot" :style="{ background: colorOf(otherId()) }"></view>
        <text class="psf-meta-t">{{ colorName }} · {{ avatarName }}</text>
      </view>
    </view>

    <view class="psf-facts">
      <text class="psf-line">{{ S.profile.relation }}</text>
      <text class="psf-line">{{ since }} 开始 · 已记录 {{ stDays }} 天</text>
    </view>

    <text class="psf-hint">{{ auth.paired ? '这些是 TA 在自己手机上设置的，TA 改了会自动同步过来。' : 'TA 还没注册配对。配对之后，TA 在自己手机上设置的头像和颜色会自动同步过来。' }}</text>
  </view>
</template>

<script>
import { S, otherId, nameOf, shortName, colorOf, avatarOf, stats } from '../js/store.js'
import { ALL_COLORS } from '../js/theme.js'
import { AVATARS, avatarArt } from '../js/avatars.js'
import { auth } from '../js/auth.js'
import { keyOf } from '../js/util.js'

export default {
  name: 'PartnerSheet',
  data() {
    return { S, auth }
  },
  computed: {
    face() { return avatarArt(avatarOf(otherId())) },
    avStyle() {
      const c = colorOf(otherId())
      return { background: 'linear-gradient(135deg,' + c + ',' + c + '22)' }
    },
    colorName() {
      return (ALL_COLORS[S.profile.partnerColor] || ALL_COLORS[0])[0]
    },
    avatarName() {
      const id = S.profile.partnerAvatar || ''
      const a = AVATARS.find(function (x) { return x.id === id })
      return a ? a.name + '头像' : '名字首字头像'
    },
    since() {
      const s = S.profile.since || ''
      return s ? (+s.slice(5, 7)) + '月' + (+s.slice(8, 10)) + '日' : ''
    },
    stDays() { return stats().days }
  },
  methods: {
    otherId,
    nameOf,
    shortName,
    colorOf
  }
}
</script>
