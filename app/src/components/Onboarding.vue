<!-- 单屏引导（2026-12-23 重设计）：注册时还没配对，「TA 是谁」没有意义；
     登录的老账号直接用云端身份进主界面，也不会走到这里——所以引导只剩一件事：
     介绍一下自己（名字/头像/专属色），一个按钮开始记录。
     内部控件沿用原 Lucian #042 的字段/头像行/色板样式（u042-fld/avs/pal）。 -->
<template>
  <view class="ob" :class="{ 'is-in': on }">
    <view class="ob-card">
      <view class="ob-brand" aria-hidden="true" v-html="HEART"></view>
      <text class="ob-h">先介绍一下自己</text>
      <text class="ob-p">名字、头像和专属色，都会显示给 TA</text>

      <view class="u042-fld ob-fld">
        <view class="u042-av" :style="avBg(ALL_COLORS[color] ? ALL_COLORS[color][1] : ALL_COLORS[0][1])">
          <!-- #ifndef MP-WEIXIN -->
          <view v-if="face(avatar)" class="u042-av-face" v-html="face(avatar)"></view>
          <!-- #endif -->
          <text class="u042-av-tx" v-show="!face(avatar)">{{ (name.trim() || '我').charAt(0) }}</text>
        </view>
        <input class="u042-fld-in" v-model="name" placeholder="写一个名字" aria-label="昵称" :focus="focusName" maxlength="12" />
        <text class="u042-fld-s">昵称</text>
      </view>

      <text class="ob-h2">选一个专属头像</text>
      <view class="u042-avs" role="radiogroup" aria-label="我的头像">
        <view
          class="u042-ava"
          :class="{ on: avatar === '' }"
          role="radio"
          :aria-checked="avatar === '' ? 'true' : 'false'"
          aria-label="用名字开头的字"
          @tap="avatar = ''"
        ><text class="u042-ava-tx">{{ (name.trim() || '我').charAt(0) }}</text></view>
        <!-- #ifndef MP-WEIXIN -->
        <view
          v-for="a in AVATARS"
          :key="a.id"
          class="u042-ava"
          :class="{ on: avatar === a.id }"
          role="radio"
          :aria-checked="avatar === a.id ? 'true' : 'false'"
          :aria-label="a.name"
          @tap="avatar = a.id"
        ><view class="u042-ava-face" v-html="face(a.id)"></view></view>
        <!-- #endif -->
      </view>

      <text class="ob-h2">选一个专属色</text>
      <view class="u042-pal" role="radiogroup" aria-label="我的专属色">
        <view
          v-for="(c, k) in ALL_COLORS"
          :key="c[0]"
          class="u042-pali"
          :class="{ on: color === k }"
          role="radio"
          :aria-checked="color === k ? 'true' : 'false'"
          :aria-label="c[0]"
          @tap="color = k"
        ><view class="u042-pali-dot" :style="{ background: c[1] }"></view></view>
      </view>
      <text class="u042-palname">{{ ALL_COLORS[color] ? ALL_COLORS[color][0] : '' }}</text>

      <view class="ob-go" role="button" aria-label="开始记录" @tap="finish"><text>开 始 记 录</text></view>
      <text class="ob-note">TA 的名字、头像和你们的关系，配对之后自动同步过来，随时都能改</text>
    </view>
  </view>
</template>

<script>
import { ALL_COLORS } from '../js/theme.js'
import { AVATARS, avatarArt } from '../js/avatars.js'
import { auth } from '../js/auth.js'
import { toast } from '../js/store.js'

const HEART = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 20 C7 15.5 4 12.6 4 9.4 C4 7 5.9 5.2 8.2 5.2 C9.7 5.2 11.1 6 12 7.3 C12.9 6 14.3 5.2 15.8 5.2 C18.1 5.2 20 7 20 9.4 C20 12.6 17 15.5 12 20 Z" fill="currentColor"/></svg>'

export default {
  name: 'Onboarding',
  emits: ['done'],
  data() {
    return { HEART, ALL_COLORS, AVATARS, name: '', color: 0, avatar: '', on: false, focusName: false }
  },
  mounted() {
    const self = this
    // 登出后再登录时引导会重走一遍（仅注册新号会到这）：名字用云端昵称预填，少打一次字
    if (auth.on && auth.nickname) this.name = auth.nickname
    setTimeout(function () { self.on = true }, 40)
  },
  methods: {
    /* 头像 SVG（v-html 用）；没选头像时返回空串，界面回退成名字首字 */
    face(id) { return avatarArt(id) },
    /* 专属色圆底：从右上到左下的浅渐变（和记录流里的头像同款） */
    avBg(hex) {
      return { background: 'linear-gradient(135deg,' + hex + ',' + hex + '22)' }
    },
    finish() {
      if (!this.name.trim()) {
        toast('先写一个自己的名字')
        this.focusName = false
        this.$nextTick(() => { this.focusName = true })
        return
      }
      // TA 的名字/头像/关系都不在这里定：配对后云端自动同步，关系随时能在「我的资料」里改
      this.$emit('done', {
        name: this.name.trim(),
        color: this.color,
        avatar: this.avatar
      })
    }
  }
}
</script>
