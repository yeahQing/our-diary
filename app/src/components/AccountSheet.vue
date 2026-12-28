<!-- 账号：注册 / 登录 / 修改密码 / 退出登录 / 服务器地址。
     没接云端前，这里会提示「云服务还没配置好」，其它功能照常用。 -->
<template>
  <view class="acc">
    <!-- 已登录 -->
    <block v-if="auth.on">
      <view class="acc-me">
        <view class="app-dot" :style="{ background: ALL_COLORS[auth.color] && ALL_COLORS[auth.color][1] }"></view>
        <view class="acc-me-t">
          <text class="acc-b">{{ auth.nickname }}</text>
          <text class="acc-s">账号 {{ auth.name }}</text>
        </view>
      </view>
      <view class="acc-tip">
        <text>{{ pairText }}</text>
      </view>

      <block v-if="changing">
        <view class="app-field" :class="{ 'is-focus': fi === 0 }">
          <input class="app-field-in" v-model="oldPw" password placeholder="旧密码" :focus="fi === 0" @focus="fi = 0" @blur="fi = -1" />
        </view>
        <view class="app-field" :class="{ 'is-focus': fi === 1 }">
          <input class="app-field-in" v-model="newPw" password placeholder="新密码（6 位以上）" :focus="fi === 1" @focus="fi = 1" @blur="fi = -1" />
        </view>
        <view class="app-row">
          <view class="app-btn" @tap="changing = false"><text>取消</text></view>
          <view class="app-btn is-pri" :class="{ 'is-busy': busy }" @tap="savePw"><text>保存新密码</text></view>
        </view>
      </block>
      <block v-else>
        <view class="app-linkbtn" @tap="changing = true; fi = -1"><text>修改密码（改完其它设备要重新登录）</text></view>
        <view class="app-btn acc-out" @tap="doLogout"><text>退出登录</text></view>
      </block>
    </block>

    <!-- 未登录：登录 / 注册 -->
    <block v-else>
      <view class="u042-chips acc-tabs" role="tablist" aria-label="登录或注册">
        <view class="u042-chip" :class="{ on: mode === 'login' }" @tap="mode = 'login'"><text>登录</text></view>
        <view class="u042-chip" :class="{ on: mode === 'reg' }" @tap="mode = 'reg'"><text>注册</text></view>
      </view>

      <view class="app-field" :class="{ 'is-focus': fi === 0 }">
        <input class="app-field-in" v-model="name" :placeholder="mode === 'reg' ? '起个登录名（小写字母数字）' : '登录名'" :focus="fi === 0" @focus="fi = 0" @blur="fi = -1" />
      </view>
      <view class="app-field" :class="{ 'is-focus': fi === 1 }">
        <input class="app-field-in" v-model="pw" password placeholder="密码（6 位以上）" :focus="fi === 1" @focus="fi = 1" @blur="fi = -1" />
      </view>
      <view class="app-field" v-if="mode === 'reg'" :class="{ 'is-focus': fi === 2 }">
        <input class="app-field-in" v-model="nick" placeholder="在里面显示的名字（可不填）" :focus="fi === 2" @focus="fi = 2" @blur="fi = -1" />
      </view>

      <view class="app-btn is-pri acc-go" :class="{ 'is-busy': busy }" @tap="go">
        <text>{{ mode === 'reg' ? '注册并登录' : '登录' }}</text>
      </view>
      <text class="acc-note">{{ mode === 'reg' ? '注册后和 TA 各自登录、输入邀请码配对，就能互相看到记录了' : '换手机后登录，记录会自动跟过来' }}</text>
    </block>
  </view>
</template>

<script>
import { auth, register, login, logout, changePw, fireLoginDone } from '../js/auth.js'
import { S, toast } from '../js/store.js'
import { ALL_COLORS } from '../js/theme.js'
import { onLoggedOut } from '../js/sync.js'

export default {
  name: 'AccountSheet',
  data() {
    return {
      auth, ALL_COLORS,
      mode: 'login', name: '', pw: '', nick: '',
      changing: false, oldPw: '', newPw: '',
      busy: false, fi: -1
    }
  },
  computed: {
    pairText() {
      if (auth.paired) return '已和「' + (S.profile.partnerName || (auth.partner && auth.partner.nickname) || 'TA') + '」配对，记录在云端互相可见'
      return '还没配对：在「我们」页生成邀请码给 TA'
    }
  },
  methods: {
    async go() {
      if (this.busy) return
      this.busy = true
      try {
        if (this.mode === 'reg') {
          // 注册时默认带上本机已选的昵称、专属色和头像
          await register(this.name.trim(), this.pw, this.nick.trim() || this.name.trim(), S.profile.color, S.profile.avatar)
          toast('注册好了，欢迎')
        } else {
          await login(this.name.trim(), this.pw)
          toast('登录好了')
        }
        // 登录/注册一成功就交给外层：先把本机数据换到这个账号名下，再拿配对信息、起同步
        fireLoginDone(this.mode)
      } catch (e) {
        toast((e && e.msg) || '没成功，稍后再试')
      } finally {
        this.busy = false
      }
    },
    async savePw() {
      if (this.busy) return
      this.busy = true
      try {
        await changePw(this.oldPw, this.newPw)
        toast('密码改好了，请重新登录')
        this.changing = false
        this.oldPw = this.newPw = ''
      } catch (e) {
        toast((e && e.msg) || '没改成')
      } finally {
        this.busy = false
      }
    },
    async doLogout() {
      await logout()
      onLoggedOut()
      toast('已退出登录（记录还在这台手机上）')
    },
  }
}
</script>
