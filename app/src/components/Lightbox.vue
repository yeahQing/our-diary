<!-- Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061 -->
<!-- 照片大图。原元素自带一个两列缩略图网格；这里去掉网格，改成给页面里任意位置的照片缩略图接上：
     点开后从缩略图位置放大到全屏，双击放大、左右切图、下拉关闭，都和原来一样。
     原元素用网页动画接口做放大和切换的动画，这里改成样式过渡和样式动画（时长、曲线不变，见 app.css）；
     缩略图的位置由页面测量后写上来。 --><template>
  <view id="lb-root" class="lightbox">
    <view
      class="ux u061"
      :class="{ 'is-open': on, 'is-ready': ready, 'is-zoom': z > 1, 'no-anim': noAnim }"
      :style="rootStyle"
    >
      <view class="u061-scrim" aria-hidden="true" @tap="close"></view>
      <view
        ref="view"
        class="u061-view"
        :style="viewStyle"
        role="dialog"
        aria-modal="true"
        aria-label="照片"
        :aria-hidden="on ? 'false' : 'true'"
        @touchstart="ts"
        @touchmove="tm"
        @touchend="te"
        @touchcancel="te"
        @tap="vtap"
      >
        <view class="u061-img" :class="imgCls" :style="imgStyle">
          <!-- 大图用 aspectFit：aspectFill 会把竖图/横图裁掉边，看照片的人还以为图坏了 -->
          <image v-if="p.src && !err" class="app-img" :src="p.src" mode="aspectFit" @error="onErr"></image>
          <view v-else-if="p.src && err" class="lb-errbox"><text>照片加载失败了，下拉关闭后再试</text></view>
          <!-- #ifndef MP-WEIXIN -->
          <view v-else class="lb-art" v-html="artHtml"></view>
          <!-- #endif -->
          <!-- #ifdef MP-WEIXIN -->
          <view v-else class="lb-art-mp" :style="{ background: 'linear-gradient(180deg,' + (p.g ? p.g[0] : '#333') + ' 0%,' + (p.g ? p.g[1] : '#555') + ' 55%,' + (p.g ? p.g[2] : '#222') + ' 100%)' }"></view>
          <!-- #endif -->
        </view>
        <view class="u061-ui">
          <text class="u061-zoom">{{ z > 1 ? '双击还原' : '双击放大' }}</text>
          <AppIcon class="u061-x" name="x24" color="white" aria-label="关闭" @tap.stop="close" @touchstart.stop />
          <view class="u061-cap" aria-live="polite">
            <view>
              <text class="u061-s">{{ p.s || '' }}</text>
              <text class="u061-b">{{ p.t || '' }}</text>
            </view>
            <text class="u061-e">{{ cur + 1 }} / {{ photos.length }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { LB, closeLB } from '../js/lightbox.js'
import { art, X24 } from '../js/icons.js'
import { bindMouse } from '../js/touch.js'

const TH = '18px'
const FULL = { l: 0, t: 0, w: '100%', h: '100%', r: '0px' }
function clamp(v, lo, hi) { return Math.min(0, Math.max(lo, v)) }

export default {
  name: 'Lightbox',
  components: { AppIcon },
  data() {
    return {
      X24, LB, on: false, ready: false, photos: [], cur: 0, z: 1, err: false,
      box: Object.assign({}, FULL), noAnim: true, so: '1',
      viewTf: '', imgTf: '', smooth: true, animCls: '',
      W: 375, H: 812, ox: 0, oy: 0
    }
  },
  computed: {
    p() { return this.photos[this.cur] || {} },
    artHtml() { return this.p.src ? '' : art(this.p) },
    rootStyle() { return { '--so': this.so } },
    viewStyle() {
      const b = this.box
      return {
        '--vl': b.l + 'px', '--vt': b.t + 'px', '--vw': b.w, '--vh': b.h, '--vr': b.r,
        transform: this.viewTf
      }
    },
    imgStyle() { return { transform: this.imgTf } },
    imgCls() { return { now: !this.smooth } }
  },
  watch: {
    'LB.seq'() {
      const r = LB.req
      if (!r) { if (this.on) this.close(); return }
      if (!this.on) this.open(r.photos, r.index, r.thumbId)
    }
  },
  mounted() {
    bindMouse(this, 'view', {
      down: (p) => this.begin(p.x, p.y),
      move: (p) => this.drag(p.x, p.y),
      up: (p) => this.finish(p.x, p.y)
    })
  },
  methods: {
    tf() {
      return 'translate(' + this.tx + 'px,' + this.ty + 'px) scale(' + this.z + ')'
    },
    /* 量一下页面的大小和被点的缩略图的位置 */
    measure(cb) {
      const q = uni.createSelectorQuery().select('#lb-root').boundingClientRect()
      if (this.thumbId) q.select('#' + this.thumbId).boundingClientRect()
      q.exec(function (res) { cb(res && res[0], (res && res[1]) || null) })
    },
    open(photos, index, thumbId) {
      this.photos = photos
      this.cur = index
      this.thumbId = thumbId
      this.z = 1
      this.tx = 0
      this.ty = 0
      this.imgTf = ''
      this.viewTf = ''
      this.so = '1'
      this.ready = false
      this.err = false
      this.noAnim = true
      const self = this
      this.measure(function (R, r) {
        if (R) { self.W = R.width; self.H = R.height; self.ox = R.left; self.oy = R.top }
        self.box = r
          ? { l: r.left - R.left, t: r.top - R.top, w: r.width + 'px', h: r.height + 'px', r: TH }
          : Object.assign({}, FULL)
        self.on = true
        LB.away = thumbId
        setTimeout(function () {
          self.noAnim = false
          self.box = Object.assign({}, FULL)
          setTimeout(function () { self.ready = true }, 540)
        }, 60)
      })
    },
    close() {
      if (!this.on) return
      const self = this
      this.ready = false
      this.z = 1
      this.tx = 0
      this.ty = 0
      this.imgTf = ''
      this.viewTf = ''
      this.so = '0'
      this.measure(function (R, r) {
        // R 可能量不到（页面刚好在切换），没有参照点就直接收起
        if (r && R) self.box = { l: r.left - R.left, t: r.top - R.top, w: r.width + 'px', h: r.height + 'px', r: TH }
        setTimeout(function () {
          self.on = false
          self.noAnim = true
          self.so = '1'
          self.box = Object.assign({}, FULL)
          LB.away = ''
          closeLB()
        }, 540)
      })
    },
    onErr() { this.err = true },
    setZoom(nz, px, py) {
      const W = this.W, H = this.H, z = this.z
      if (nz > 1) {
        this.tx = clamp(px - (px - this.tx) * nz / z, W - W * nz, 0)
        this.ty = clamp(py - (py - this.ty) * nz / z, H - H * nz, 0)
      } else {
        this.tx = 0
        this.ty = 0
      }
      this.z = nz
      this.imgTf = this.tf()
    },
    go(d) {
      const n = this.photos.length
      if (!this.on || n < 2) return
      this.cur = (this.cur + d + n) % n
      this.z = 1
      this.tx = 0
      this.ty = 0
      this.err = false
      this.imgTf = ''
      const self = this
      this.animCls = ''
      this.$nextTick(function () {
        self.animCls = d > 0 ? 'lb-next' : 'lb-prev'
        setTimeout(function () { self.animCls = '' }, 450)
      })
    },
    /* ---------- 手势 ---------- */
    begin(x, y) {
      if (!this.on) return
      this.sx = x
      this.sy = y
      this.bx = this.tx
      this.by = this.ty
      this.mode = 'wait'
    },
    drag(x, y) {
      if (!this.mode) return
      const dx = x - this.sx, dy = y - this.sy
      if (this.mode === 'wait' && Math.hypot(dx, dy) > 6) {
        this.mode = this.z > 1 ? 'pan' : Math.abs(dy) > Math.abs(dx) ? 'down' : 'side'
        if (this.mode === 'down') this.noAnim = true
        else this.smooth = false
      }
      if (this.mode === 'pan') {
        const z = this.z
        this.tx = clamp(this.bx + dx, this.W - this.W * z, 0)
        this.ty = clamp(this.by + dy, this.H - this.H * z, 0)
        this.imgTf = this.tf()
      } else if (this.mode === 'down') {
        const d = Math.max(0, dy)
        this.viewTf = 'translateY(' + d + 'px) scale(' + (1 - d / 1600) + ')'
        this.so = Math.max(0.2, 1 - d / 300).toFixed(2)
      } else if (this.mode === 'side') {
        this.imgTf = 'translateX(' + dx * 0.5 + 'px)'
      }
    },
    finish(x, y) {
      if (!this.mode) return
      const dx = x - this.sx, dy = y - this.sy, m = this.mode
      this.mode = ''
      this.smooth = true
      if (m === 'down') {
        this.noAnim = false
        if (dy > 110) { this.close(); return }
        this.viewTf = ''
        this.so = '1'
      } else if (m === 'side') {
        this.imgTf = ''
        if (Math.abs(dx) > 70) this.go(dx < 0 ? 1 : -1)
      }
    },
    pt(e) {
      const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0])
      return t ? { x: t.clientX, y: t.clientY } : { x: e.detail ? e.detail.x : 0, y: e.detail ? e.detail.y : 0 }
    },
    ts(e) { const p = this.pt(e); this.begin(p.x, p.y) },
    tm(e) { const p = this.pt(e); this.drag(p.x, p.y) },
    te(e) { const p = this.pt(e); this.finish(p.x, p.y) },
    /* 双击：放大 / 还原 */
    vtap(e) {
      const p = this.pt(e), now = Date.now()
      if (now - (this.lastTap || 0) < 300) {
        this.lastTap = 0
        this.smooth = true
        this.setZoom(this.z > 1 ? 1 : 2, p.x - this.ox, p.y - this.oy)
      } else {
        this.lastTap = now
      }
    }
  }
}
</script>
