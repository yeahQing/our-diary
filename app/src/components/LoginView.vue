<!-- 登录 / 注册：独立的整页。这个 App 是登录优先——没有账号就进不了主界面，
     所以这一页承担「第一次见面的全部」：品牌、登录、注册、以及出错时的解释。
     成功后核对配对信息再 emit done，由外层决定接下来是引导还是主界面。 -->
<template>
  <view class="login">
    <view class="login-brand">
      <view class="login-pair" aria-hidden="true">
        <view class="login-pa pa-l" :style="{ background: 'linear-gradient(135deg,#B8523F,#B8523F22)' }">
          <!-- #ifndef MP-WEIXIN -->
          <view class="login-pa-face" v-html="ART.cat"></view>
          <!-- #endif -->
        </view>
        <view class="login-pa pa-r" :style="{ background: 'linear-gradient(135deg,#4F8F79,#4F8F7922)' }">
          <!-- #ifndef MP-WEIXIN -->
          <view class="login-pa-face" v-html="ART.rabbit"></view>
          <!-- #endif -->
        </view>
        <view class="login-heart" v-html="HEART"></view>
      </view>
      <text class="login-name">爱同框</text>
      <text class="login-slogan">每天一句，存成两个人的回忆</text>
    </view>

    <view class="login-card">
      <view class="login-seg" role="tablist" aria-label="登录或注册">
        <view class="login-thumb" :class="{ r: mode === 'reg' }" aria-hidden="true"></view>
        <view class="login-seg-i" :class="{ on: mode === 'login' }" role="tab" :aria-selected="mode === 'login' ? 'true' : 'false'" @tap="mode = 'login'"><text>登录</text></view>
        <view class="login-seg-i" :class="{ on: mode === 'reg' }" role="tab" :aria-selected="mode === 'reg' ? 'true' : 'false'" @tap="mode = 'reg'"><text>注册</text></view>
      </view>

      <view class="login-fld">
        <input class="login-in" v-model="name" placeholder="登录名（小写字母/数字/下划线）" aria-label="登录名" :maxlength="20" confirm-type="next" />
      </view>
      <view class="login-fld">
        <input class="login-in" v-model="pw" placeholder="密码（6 位以上）" aria-label="密码" password :maxlength="64" confirm-type="next" />
      </view>
      <view v-if="mode === 'reg'" class="login-fld">
        <input class="login-in" v-model="nick" placeholder="昵称（不填就用登录名）" aria-label="昵称" :maxlength="12" confirm-type="done" />
      </view>

      <view class="login-go" role="button" :aria-busy="busy ? 'true' : 'false'" @tap="go">
        <text>{{ busy ? '稍等…' : mode === 'login' ? '登录' : '注册并开始' }}</text>
      </view>
      <text class="login-tip">{{ mode === 'login' ? '换手机后登录，记录会自动跟过来' : '注册后会创建你们俩的同步空间' }}</text>
      <text v-if="err" class="login-err">{{ err }}</text>
    </view>
  </view>
</template>

<script>
import { register, login, fireLoginDone } from '../js/auth.js'
import { toast } from '../js/store.js'
import { avatarArt } from '../js/avatars.js'

/* 品牌处的小爱心 */
const HEART = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path d="M24 41 C10 30 5 21 8 14 C11 8 19 8 24 15 C29 8 37 8 40 14 C43 21 38 30 24 41 Z" fill="#F7C8B8" stroke="#B8523F" stroke-width="3" stroke-linejoin="round"/></svg>'

export default {
  name: 'LoginView',
  data() {
    return {
      ART: { cat: avatarArt('cat'), rabbit: avatarArt('rabbit') },
      HEART,
      mode: 'login', name: '', pw: '', nick: '', busy: false, err: ''
    }
  },
  methods: {
    async go() {
      if (this.busy) return
      const name = this.name.trim().toLowerCase()
      const pw = this.pw
      this.err = ''
      if (!/^[a-z0-9_]{3,20}$/.test(name)) { this.err = '登录名要 3~20 位小写字母、数字或下划线'; return }
      if (pw.length < 6 || pw.length > 64) { this.err = '密码要 6~64 位'; return }
      this.busy = true
      try {
        if (this.mode === 'reg') {
          await register(name, pw, this.nick.trim() || name, 0, '')
          toast('注册好了，欢迎')
        } else {
          await login(name, pw)
          toast('登录好了')
        }
        // 一登录成功就交给外层：先把本机数据换到这个账号名下（上一个账号的名字和记录不能
        // 冒出来），配对信息和同步引擎由外层接着做。这里必须走模块回调：auth.on 一变真，
        // 这个组件就会被外层卸载，卸载后再 $emit 事件会丢
        fireLoginDone(this.mode)
      } catch (e) {
        this.err = (e && e.msg) || '没成功，稍后再试'
      } finally {
        this.busy = false
      }
    }
  }
}
</script>
