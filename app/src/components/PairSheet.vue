<!-- 配对：生成我的邀请码给 TA，或输入 TA 的邀请码（App 上也可以扫 TA 屏幕上的码）。
     配对成功后本机的真实记录会整批同步到云端，双方互相可见。 -->
<template>
  <view class="pair">
    <!-- 未登录 -->
    <block v-if="!auth.on">
      <text class="pair-tip">先在「账号」里注册 / 登录，再回来配对。</text>
    </block>

    <!-- 已配对 -->
    <block v-else-if="auth.paired">
      <view class="acc-me">
        <view class="app-dot" :style="{ background: ALL_COLORS[pcolor] && ALL_COLORS[pcolor][1] }"></view>
        <view class="acc-me-t">
          <text class="acc-b">{{ auth.partner ? auth.partner.nickname : 'TA' }}</text>
          <text class="acc-s">已配对 · 记录互相可见</text>
        </view>
      </view>
      <view class="app-btn pair-un" @tap="doUnbind"><text>解除配对</text></view>
      <text class="pair-tip">解除后这份云端记录不再互通；两台手机上已收到的内容仍会保留。想重新配对会开一个新的同步空间。</text>
    </block>

    <!-- 未配对：邀请码 -->
    <block v-else>
      <view class="pair-code-box">
        <block v-if="code">
          <text class="pair-code">{{ code }}</text>
          <text class="pair-s">把这串邀请码给 TA（{{ leftMin }} 分钟内有效），或让 TA 扫下面的二维码</text>
          <view class="pair-qr" v-html="qrSvg" aria-label="邀请码二维码"></view>
          <view class="pair-copy app-btn" @tap="copyCode"><text>复制邀请码</text></view>
        </block>
        <block v-else>
          <view class="pair-gen" :class="{ 'is-busy': busy }" role="button" @tap="makeCode"><text>生成我的邀请码</text></view>
          <text class="pair-s">生成后把码发给 TA，TA 在这里输入就配上了</text>
        </block>
      </view>

      <view class="pair-or"><text>或者</text></view>

      <view class="app-field" :class="{ 'is-focus': fi === 0 }">
        <input class="app-field-in pair-in" v-model="theirCode" type="number" maxlength="6" placeholder="输入 TA 的邀请码" :focus="fi === 0" @focus="fi = 0" @blur="fi = -1" />
      </view>
      <view class="app-row">
        <view class="app-btn is-pri" :class="{ 'is-busy': busy }" @tap="doBind"><text>绑定</text></view>
        <!-- #ifdef APP-PLUS -->
        <view class="app-btn" @tap="scan"><text>扫码填入</text></view>
        <!-- #endif -->
      </view>
      <text class="pair-tip">一个人同时只能和一位配对。配对后本机的记录会自动同步到云端。</text>
    </block>
  </view>
</template>

<script>
import { auth, makeInvite, bindByCode, unbind, refreshPair } from '../js/auth.js'
import { S, toast } from '../js/store.js'
import { ALL_COLORS } from '../js/theme.js'
import { onPaired, onUnpaired } from '../js/sync.js'
import qrcode from 'qrcode-generator'

/* 把邀请码画成二维码（内联 SVG，App/网页都能直接显示）。
   内容带应用前缀，对方扫码后从里面取出 6 位数字。 */
function qrSvgOf(code) {
  const qr = qrcode(0, 'M')
  qr.addData('ourdiary:' + code)
  qr.make()
  const n = qr.getModuleCount()
  const q = 2
  let rects = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) rects += '<rect x="' + (c + q) + '" y="' + (r + q) + '" width="1" height="1"/>'
    }
  }
  const size = n + q * 2
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges"><rect x="0" y="0" width="' + size + '" height="' + size + '" fill="#FFFDF9"/><g fill="#3A2B24">' + rects + '</g></svg>'
}

export default {
  name: 'PairSheet',
  data() {
    return { auth, ALL_COLORS, code: '', codeExpire: 0, qrSvg: '', theirCode: '', busy: false, fi: -1, now: Date.now() }
  },
  computed: {
    pcolor() { return (auth.partner && auth.partner.color) || 0 },
    leftMin() {
      const m = Math.max(0, Math.ceil((this.codeExpire - this.now) / 60000))
      return m || 1
    }
  },
  mounted() {
    const self = this
    this.tick = setInterval(function () { self.now = Date.now() }, 1000)
    // 邀请码亮着的时候，每 4 秒问一次「对方是不是已经绑定了」；绑上就切换到已配对状态
    this.waitBind = setInterval(async function () {
      if (!self.code || self.busy || !auth.on) return
      const d = await refreshPair()
      if (d) {
        self.code = ''
        onPaired()
        toast('TA 已经和你配对成功了')
      }
    }, 4000)
  },
  beforeUnmount() {
    clearInterval(this.tick)
    clearInterval(this.waitBind)
  },
  methods: {
    async makeCode() {
      if (this.busy) return
      this.busy = true
      try {
        const d = await makeInvite()
        this.code = d.code
        this.codeExpire = d.expire
        this.qrSvg = qrSvgOf(d.code)
      } catch (e) {
        toast((e && e.msg) || '没生成出来')
      } finally {
        this.busy = false
      }
    },
    copyCode() {
      uni.setClipboardData({
        data: this.code,
        // #ifdef H5
        // 网页版复制成功后自带「已复制」提示，这里不用再弹一个
        // #endif
        // #ifndef H5
        success() { toast('邀请码已复制，发给 TA 吧') },
        // #endif
        fail() { toast('没复制上，手动抄一下邀请码') }
      })
    },
    async doBind() {
      const code = this.theirCode.trim()
      if (this.busy || !/^\d{6}$/.test(code)) { toast('要 6 位数字邀请码'); return }
      this.busy = true
      try {
        // 绑定时把自己的关系播种到新配对空间里，之后要改就得走双方同意
        await bindByCode(code, S.profile.relation)
        onPaired()
        toast('配对成功！本机记录开始同步到云端')
        this.theirCode = ''
      } catch (e) {
        toast((e && e.msg) || '没配上')
      } finally {
        this.busy = false
      }
    },
    /* #ifdef APP-PLUS */
    scan() {
      uni.scanCode({
        onlyFromCamera: false,
        success: (r) => {
          const m = String(r.result || '').match(/(\d{6})/)
          this.theirCode = m ? m[1] : String(r.result || '').trim()
          toast('已填入，点「绑定」')
        },
        fail() { }
      })
    },
    /* #endif */
    async doUnbind() {
      const self = this
      uni.showModal({
        title: '解除配对？',
        content: '解除后云端记录不再互通，重新配对会开一个新的同步空间。',
        confirmText: '解除',
        cancelText: '先不了',
        confirmColor: '#D14545',
        success: async function (r) {
          if (!r.confirm) return
          try {
            await unbind()
            onUnpaired()
            toast('已解除配对')
          } catch (e) {
            toast((e && e.msg) || '没解除成功')
          }
        }
      })
    }
  }
}
</script>
