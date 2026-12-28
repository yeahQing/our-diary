<!-- Lucian UX/UI Prompt #078 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#078 -->
<!-- Lucian UX/UI Prompt #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#333 -->
<!-- Lucian UX/UI Prompt #355 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#355 -->
<!-- 输入区：#078 的输入条和「正在编辑」提示条，#333 的按住录音，#355 的保存状态胶囊，合并成一个。
     #333 原元素自带一个输入条，这里挂在 #078 的输入条上（输入条同时带 u333 类）。
     原元素用指针事件监听按住、左滑；uni-app 里统一用触摸事件，电脑上试用网页版时由鼠标事件转换。
     录音时色块飞向垃圾桶的动画，由网页动画接口改成了样式动画（见 app.css）。 -->
<template>
  <view class="ux u078 u333 cmp" :class="{ 'is-rec': rec, 'is-trash': trash }" :style="cmpStyle">
    <view class="cmp-chips">
      <view class="app-chip cmp-mood" :class="{ 'is-on': moodSet }" aria-label="今天的心情" @tap="$emit('mood')">
        <text>{{ moodText }}</text>
      </view>
      <view class="app-chip cmp-wx" aria-label="天气" @tap="$emit('wx')">
        <text>{{ wxText }}</text>
      </view>
      <view class="cmp-save">
        <view class="ux u355 app-save" :data-s="S.save.s" role="status">
          <view class="u355-st">
            <AppIcon class="sv" name="cloud" color="mint" />
            <text class="u355-tx">{{ saveText }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 正在编辑的提示条（#078） -->
    <view class="u078-reply" :class="{ on: !!edit }">
      <view>
        <view class="u078-rbox">
          <view class="u078-rt">
            <text class="u078-rb-t">{{ edit ? '正在编辑 · ' + edit.hm : '' }}</text>
            <text class="u078-rb-x">{{ edit ? (edit.text || '') : '' }}</text>
          </view>
          <AppIcon class="u078-rx" name="x12" color="ink" aria-label="取消编辑" @tap="cancelEdit" />
        </view>
      </view>
    </view>

    <!-- 待发送的照片 -->
    <view class="cmp-tray" v-if="picks.length">
      <view class="cmp-pick" v-for="(p, k) in picks" :key="k">
        <image v-if="p.src" class="app-img" :src="p.src" mode="aspectFill"></image>
        <!-- #ifndef MP-WEIXIN -->
          <view v-else class="lb-art" v-html="p.html"></view>
          <!-- #endif -->
          <!-- #ifdef MP-WEIXIN -->
          <view v-else class="lb-art-mp" :style="{ background: 'linear-gradient(180deg,' + p.g[0] + ' 0%,' + p.g[1] + ' 55%,' + p.g[2] + ' 100%)' }"></view>
          <!-- #endif -->
        <AppIcon class="cmp-pick-x" name="x12" color="white" aria-label="移除这张照片" @tap="rmPick(k)" />
      </view>
    </view>

    <!-- 输入条（#078 + #333） -->
    <view class="u078-bar u333-bar" :class="{ 'is-focus': focus }">
      <view class="u333-rec" aria-hidden="true">
        <view class="u333-dot"></view>
        <text class="u333-tm">{{ tm }}</text>
        <view class="u333-wv">
          <view v-for="(h, k) in bars" :key="recN + '-' + k" class="b" :style="{ height: h + 'px' }"></view>
        </view>
      </view>
      <view class="u333-cx" aria-hidden="true"><text>‹ 左滑取消</text></view>
      <AppIcon class="u333-trash" name="trash" color="accent" />
      <view class="u333-bl" aria-hidden="true"></view>

      <AppIcon class="cmp-add" name="plus" color="ink" aria-label="添加照片" @tap="addPhoto" @longpress="devPhoto" />
      <input
        class="u078-in"
        v-model="text"
        :focus="wantFocus"
        placeholder="说点什么…"
        aria-label="写一条分享"
        :maxlength="2000"
        confirm-type="send"
        @focus="focus = true"
        @blur="focus = false"
        @confirm="submit"
      />
      <view v-if="nearLimit" class="cmp-cnt"><text>{{ text.length }}/2000</text></view>
      <view
        ref="mic"
        class="u078-send u333-mic"
        :class="{ go: go, 'is-bump': bumping }"
        :aria-label="go ? '发送' : '按住说话'"
        @touchstart="micDown"
        @touchmove="micMove"
        @touchend="micUp"
        @touchcancel="micCancel"
        @tap="micTap"
      >
        <AppIcon v-if="!go" class="mic" name="mic" color="ink" size="20px" />
        <AppIcon v-if="go" class="send" name="send" color="ink" size="20px" />
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { S, peek, weatherOf, toast } from '../js/store.js'
import { sync } from '../js/sync.js'
import { MOODS, MOOD_EMOJI } from '../js/moods.js'
import { recStart, recStop, recCancel, savePhoto } from '../js/audio.js'
import { art, MIC, SEND, PLUS, X12, TRASH, CLOUD } from '../js/icons.js'
import { bindMouse } from '../js/touch.js'

const DEV = process.env.NODE_ENV !== 'production'
/* 仅开发时的网页版用：浏览器工具不能选文件，长按加号放一张演示照片 */
const DEV_COLORS = [['#F2D0A4', '#D9945B', '#6E3B2A'], ['#BFD9F2', '#6FA8DC', '#1F3A5F'], ['#E6D7F5', '#B79CD6', '#4E3A6B'], ['#CFEDE6', '#6DBFB0', '#1F5A52']]

function fmt(s) {
  s = Math.floor(s)
  return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60)
}
function wxIcon(w) {
  return /^晴/.test(w) ? '☀️' : /^多云/.test(w) ? '⛅' : /^阴/.test(w) ? '☁️' : /^小雨/.test(w) ? '🌦️' : /雨/.test(w) ? '🌧️' : /^雾/.test(w) ? '🌫️' : '☁️'
}

export default {
  name: 'Composer',
  components: { AppIcon },
  props: {
    edit: { type: Object, default: null },
    dayKey: { type: String, required: true }
  },
  emits: ['send', 'cancelEdit', 'mood', 'wx'],
  data() {
    return {
      S, sync, MIC, SEND, PLUS, X12, TRASH, CLOUD,
      text: '', picks: [], focus: false, wantFocus: false,
      rec: false, trash: false, tm: '0:00', bars: [], recN: 0, dx: 0, o: '1', lv: '0', fx: 1, bumping: false
    }
  },
  computed: {
    go() { return !!(this.text.trim() || this.picks.length) },
    /* 保存状态胶囊：本机已保存之外，再把同步进度也带上 */
    saveText() {
      const t = S.save.text
      if (sync.pend > 0) return t + ' · ' + sync.pend + ' 条待同步'
      if (sync.err) return t + ' · 同步失败'
      return t
    },
    p() { return peek(this.dayKey, this.pActor()) },
    moodSet() { return !!this.p.moodSet },
    moodText() {
      if (!this.moodSet) return '心情'   // 没选过就别装作选了「一般」
      const m = this.p.mood || 3
      return MOOD_EMOJI[m] + ' ' + MOODS[m]
    },
    nearLimit() { return this.text.length > 1800 },
    wxText() {
      const w = weatherOf(this.dayKey)
      return w ? wxIcon(w) + ' ' + w : '天气 · 位置'
    },
    cmpStyle() {
      return { '--dx': this.dx + 'px', '--o': this.o, '--lv': this.lv, '--fx': this.fx }
    }
  },
  watch: {
    edit: {
      immediate: true,
      handler(e) {
        if (e) {
          this.text = e.text || ''
          this.focusInput()
        }
      }
    }
  },
  mounted() {
    this.measureFx()
    const self = this
    bindMouse(this, 'mic', {
      down: (p) => { if (!self.go) self.recBegin(p.x) },
      move: (p) => self.recMove(p.x),
      up: () => self.recEnd(true)
    })
  },
  methods: {
    pActor() {
      // 放在方法里而不是计算属性里，避免读取时顺手创建当天数据
      return S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId
    },
    /* 话筒按钮的横向位置系数：#333 原元素的输入条宽 312px，按钮中心在 290px 处，录音色块从 130px 处飞出。
       这里的输入条更宽，按按钮的实际位置把横向坐标等比换算，纵向坐标和时长不变。 */
    measureFx() {
      const self = this
      uni.createSelectorQuery().in(this)
        .select('.u078-bar').boundingClientRect()
        .select('.u333-mic').boundingClientRect()
        .exec(function (res) {
          const b = res && res[0], r = res && res[1]
          if (b && r && r.width) self.fx = ((r.left + r.width / 2 - b.left - 160) / 130) || 1
        })
    },
    focusInput() {
      const self = this
      this.wantFocus = false
      this.$nextTick(function () { self.wantFocus = true })
    },
    /* 发送（或保存编辑） */
    submit() {
      if (this.swallow) { this.swallow = false; return }      // 按住录音松开后系统会补一次点击，这里拦掉
      // maxlength 只拦键盘输入，拦不住粘贴溢出的部分；服务端 2000 字硬截断，这里先切齐，免得双端不一致
      const v = this.text.trim().slice(0, 2000)
      if (!v && !this.picks.length) {
        this.bumping = true
        setTimeout(() => { this.bumping = false }, 320)
        return
      }
      const payload = {
        text: v,
        photos: this.picks.map(function (p) { return p.src ? { src: p.src } : { g: p.g, t: '演示照片', s: '' } }),
        edit: this.edit
      }
      this.text = ''
      this.picks = []
      this.$emit('send', payload)
    },
    cancelEdit() {
      this.text = ''
      this.$emit('cancelEdit')
    },
    /* ---------- 照片 ---------- */
    addPhoto() {
      if (this.picks.length >= 2) { toast('一次最多放两张照片'); return }
      const self = this
      const pick = function (source) {
        uni.chooseImage({
          count: 2 - self.picks.length,
          sizeType: ['compressed'],
          sourceType: [source],
          success(res) {
            const paths = res.tempFilePaths || []
            paths.forEach(function (p) {
              savePhoto(p)
                .then(function (src) { self.picks.push({ src: src }) })
                .catch(function () { toast('这张照片没能保存下来，换一张试试') })
            })
            self.focusInput()
          },
          fail(err) {
            const msg = (err && err.errMsg) || ''
            if (!/cancel/i.test(msg)) toast('没能打开相册或相机')
          }
        })
      }
      // 明确分成「拍照」和「从相册选」两个入口
      uni.showActionSheet({
        itemList: ['拍照', '从相册选'],
        success(r) { pick(r.tapIndex === 0 ? 'camera' : 'album') },
        fail() { }
      })
    },
    rmPick(k) {
      const p = this.picks[k]
      this.picks.splice(k, 1)
      // 已经落盘的照片顺手删掉，不然磁盘上留一堆没人引用的文件
      if (p && p.src && /^_doc\//.test(p.src)) {
        try { uni.removeSavedFile({ filePath: p.src }) } catch (e) { }
      }
    },
    devPhoto() {
      if (!DEV) return
      if (this.picks.length >= 2) return
      const c = DEV_COLORS[this.devN = ((this.devN || 0) + 1) % DEV_COLORS.length]
      this.picks.push({ src: '', g: c, html: art({ g: c, m: 0 }) })
    },
    /* ---------- 按住录音（#333） ---------- */
    micDown(e) {
      if (this.go) return                   // 输入框里有内容时这个按钮是「发送」
      this.recBegin(e.touches && e.touches[0] ? e.touches[0].clientX : 0)
    },
    micMove(e) {
      if (e.touches && e.touches[0]) this.recMove(e.touches[0].clientX)
    },
    micUp() { this.recEnd(true) },
    micCancel() { this.recEnd(false) },
    micTap() {
      if (this.swallow) { this.swallow = false; return }
      if (this.go) this.submit()
    },
    recBegin(x) {
      if (this.rec) return
      this.rec = true
      this.canceled = false
      this.t0 = Date.now()
      this.bars = []
      this.lvN = 0
      this.lv = '0'
      this.sx = x || 0
      this.dx = 0
      this.o = '1'
      this.trash = false
      this.tm = '0:00'
      this.recN++
      const self = this
      recStart(function () {
        // 没拿到麦克风（权限被拒/设备不支持）：复位 UI，绝不能发一条没有声音的语音
        if (!self.rec) return
        self.rec = false
        clearInterval(self.iv)
        self.bars = []
        self.tm = '0:00'
        self.dx = 0
        self.o = '1'
        toast('没拿到麦克风权限，在手机设置里允许后再试')
      })
      this.iv = setInterval(function () {
        if (!self.rec) { clearInterval(self.iv); return }
        const s = (Date.now() - self.t0) / 1000
        self.tm = fmt(s)
        self.lvN += ((0.25 + Math.random() * 0.75) * (Math.sin(s * 5) * 0.3 + 0.7) - self.lvN) * 0.5
        self.lv = self.lvN.toFixed(2)
        self.bars.push(Math.max(3, self.lvN * 26) | 0)
        if (self.bars.length > 60) self.bars.shift()
        // 55 秒就自己停：系统 60 秒强停会吞掉文件回调，等用户松手就来不及了
        if (s >= 55) {
          toast('最长录 60 秒，这条帮你发出去了')
          self.recEnd(true)
        }
      }, 70)
    },
    recMove(x) {
      if (!this.rec) return
      let dx = Math.min(0, x - this.sx)
      dx = Math.max(-120, dx)
      this.dx = Math.round(dx)
      this.o = Math.max(0, 1 + dx / 90).toFixed(2)
      if (dx < -100) this.recCancel()
    },
    recEnd(send) {
      if (!this.rec) return
      this.rec = false
      clearInterval(this.iv)
      const dur = (Date.now() - this.t0) / 1000
      const ok = send && dur > 0.5
      const bars = this.bars.slice()
      const self = this
      this.dx = 0
      this.o = '1'
      this.bars = []
      this.tm = '0:00'
      // 用键盘录音时松开后不会再触发 click，所以这个标记过一会儿自动清掉，免得吞掉下一次真正的发送
      this.swallow = true
      setTimeout(function () { self.swallow = false }, 400)
      if (!ok) {
        recCancel()
        if (send) toast('说话时间太短，按住不放再试一次')
        return
      }
      recStop().then(function (audio) {
        // 拿不到声音文件就当场放弃，绝不发一条「有时长没声音」的空语音
        if (!audio) { toast('这条录音没能保存下来，再试一次吧'); return }
        self.$emit('send', { voice: true, dur: Math.min(dur, 60), bars: bars, audio: audio })
      }).catch(function () {
        toast('这条录音没能保存下来，再试一次吧')
      })
    },
    recCancel() {
      if (this.canceled || !this.rec) return
      this.canceled = true
      this.rec = false
      clearInterval(this.iv)
      recCancel()
      this.dx = 0
      this.o = '1'
      this.bars = []
      this.tm = '0:00'
      this.trash = true
      const self = this
      setTimeout(function () { self.trash = false }, 1300)
      toast('录音已取消')
    }
  }
}
</script>
