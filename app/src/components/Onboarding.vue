<!-- Lucian UX/UI Prompt #042 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#042 -->
<!-- 首次进入的分步引导：按「下一步」，进度线填充到下一个圆圈，走过的步骤变成对勾；内容朝前进的方向滑入；
     最后一步的按钮换成别的文字。原元素固定 4 步、内容写死，这里步骤数和每一步的内容由页面决定。
     设计稿里的第二步是「邀请 TA」（二维码），那要等同步功能做好才有用，这一版换成了「TA 是谁」。
     原设计稿直接改元素的行内样式来切换步骤，这里改成由页面状态算出每一步的位置和透明度。 -->
<template>
  <view class="ob" :class="{ 'is-in': on }">
    <view class="ux u042" :class="{ 'is-last': cur === steps.length - 1 }" :style="{ '--p': (cur / (steps.length - 1)).toFixed(3) }">
      <view class="u042-steps" aria-label="设置步骤">
        <view class="u042-line" aria-hidden="true"><view class="u042-fill"></view></view>
        <view v-for="(s, i) in steps" :key="s.label" class="u042-st" :class="{ done: i < cur, cur: i === cur }">
          <view
            class="u042-dot"
            role="button"
            :aria-label="'第 ' + (i + 1) + ' 步，' + s.label + (i < cur ? '，已完成' : i === cur ? '，当前步骤' : '')"
            :aria-current="i === cur ? 'step' : 'false'"
            @tap="backTo(i)"
          >
            <text class="u042-num">{{ i + 1 }}</text>
            <AppIcon class="sv" name="check16" color="white" />
          </view>
          <text class="u042-lab">{{ s.label }}</text>
        </view>
      </view>

      <view class="u042-view" aria-live="polite">
        <view
          v-for="(s, i) in steps"
          :key="s.label"
          class="u042-pane"
          :class="{ on: i === cur, 'no-t': entering && i === cur }"
          :aria-hidden="i === cur ? 'false' : 'true'"
          :style="paneStyle(i)"
        >
          <scroll-view v-if="i === cur" class="u042-pane-body" scroll-y>
            <!-- 第 1 步：我是谁 -->
            <block v-if="i === 0">
              <text class="u042-h4">先介绍一下自己</text>
              <text class="u042-p">这是 TA 看到的名字</text>
              <view class="u042-fld">
                <view class="u042-av" :style="{ background: 'linear-gradient(135deg,' + COLORS.me[color][1] + ',' + COLORS.me[color][1] + '22)' }"></view>
                <input class="u042-fld-in" v-model="name" placeholder="写一个名字" aria-label="昵称" :focus="focusAt === 0" maxlength="12" />
                <text class="u042-fld-s">昵称</text>
              </view>
              <text class="u042-h4 u042-sub">选一个专属色</text>
              <view class="u042-chips" role="radiogroup" aria-label="我的专属色">
                <view
                  v-for="(c, k) in MY_COLORS"
                  :key="c"
                  class="u042-chip"
                  :class="{ on: color === k }"
                  role="radio"
                  :aria-checked="color === k ? 'true' : 'false'"
                  @tap="color = k"
                ><view class="app-dot" :style="{ background: COLORS.me[k][1] }"></view><text>{{ c }}</text></view>
              </view>
            </block>

            <!-- 第 2 步：TA 是谁 -->
            <block v-else-if="i === 1">
              <text class="u042-h4">TA 是谁</text>
              <text class="u042-p">先把 TA 的名字写上，之后可以随时改</text>
              <view class="u042-fld">
                <view class="u042-av" :style="{ background: 'linear-gradient(135deg,' + COLORS.them[pcolor][1] + ',' + COLORS.them[pcolor][1] + '22)' }"></view>
                <input class="u042-fld-in" v-model="pname" placeholder="TA 的名字" aria-label="TA 的昵称" :focus="focusAt === 1" maxlength="12" />
                <text class="u042-fld-s">昵称</text>
              </view>
              <text class="u042-h4 u042-sub">你们是什么关系？</text>
              <view class="u042-chips" role="radiogroup" aria-label="关系">
                <view
                  v-for="r in RELATIONS"
                  :key="r"
                  class="u042-chip"
                  :class="{ on: relation === r }"
                  role="radio"
                  :aria-checked="relation === r ? 'true' : 'false'"
                  @tap="relation = r"
                ><text>{{ r }}</text></view>
              </view>
              <text class="u042-h4 u042-sub">TA 的专属色</text>
              <view class="u042-chips" role="radiogroup" aria-label="TA 的专属色">
                <view
                  v-for="(c, k) in THEIR_COLORS"
                  :key="c"
                  class="u042-chip"
                  :class="{ on: pcolor === k }"
                  role="radio"
                  :aria-checked="pcolor === k ? 'true' : 'false'"
                  @tap="pcolor = k"
                ><view class="app-dot" :style="{ background: COLORS.them[k][1] }"></view><text>{{ c }}</text></view>
              </view>
            </block>

            <!-- 第 3 步：演示记录 -->
            <block v-else-if="i === 2">
              <text class="u042-h4">先放一些演示记录吗？</text>
              <text class="u042-p">演示记录是编好的 7 个月内容，用来试试回看、筛选和日历。里面的名字会换成你们俩的，随时可以在「我们」里清除。</text>
              <view class="u042-sw" :class="{ on: demo }" role="switch" :aria-checked="demo ? 'true' : 'false'" aria-label="放一些演示记录" @tap="demo = !demo">
                <view class="u042-sw-t"><text>放一些演示记录</text><text class="u042-sw-s">{{ demo ? '会放进大约 100 天的演示内容' : '从空白开始' }}</text></view>
                <view class="u042-knob"></view>
              </view>
            </block>

            <!-- 第 4 步：开始 -->
            <block v-else>
              <view class="u042-done">
                <view class="u042-big" :class="{ 'is-on': on }"><AppIcon class="sv" name="check34" color="white" /></view>
                <text class="u042-h4">都准备好了</text>
                <text class="u042-p u042-done-p">从今天开始，每天留下一句</text>
              </view>
            </block>
          </scroll-view>
        </view>
      </view>

      <view class="u042-foot">
        <view class="u042-b u042-prev" :aria-disabled="cur === 0 ? 'true' : 'false'" @tap="prev"><text>上一步</text></view>
        <view class="u042-b u042-next" @tap="next"><text>{{ cur === steps.length - 1 ? '开始记录' : '下一步' }}</text></view>
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { CHECK16, CHECK34 } from '../js/icons.js'
import { RELATIONS } from '../js/theme.js'
import { COLORS, MY_COLORS, THEIR_COLORS } from '../js/theme.js'
import { toast } from '../js/store.js'

export default {
  name: 'Onboarding',
  components: { AppIcon },
  emits: ['done'],
  data() {
    return {
      CHECK16, CHECK34, COLORS, MY_COLORS, THEIR_COLORS, RELATIONS,
      steps: [{ label: '我是谁' }, { label: 'TA 是谁' }, { label: '演示记录' }, { label: '开始' }],
      cur: 0, dir: 1, entering: false, on: false, focusAt: -1,
      name: '', color: 0, pname: '', pcolor: 0, relation: RELATIONS[0], demo: true
    }
  },
  mounted() {
    const self = this
    setTimeout(function () { self.on = true }, 40)
  },
  methods: {
    paneStyle(i) {
      if (i === this.cur) {
        if (this.entering) return { opacity: 0, transform: 'translateX(' + (this.dir * 40) + '%)' }
        return { opacity: 1, transform: 'none' }
      }
      return { opacity: 0, transform: 'translateX(' + (i < this.cur ? -40 : 40) + '%)' }
    },
    go(i) {
      if (i < 0 || i > this.steps.length - 1 || i === this.cur) return
      const self = this
      this.dir = i > this.cur ? 1 : -1
      this.entering = true
      this.cur = i
      // 先把新的这一步摆到进来的方向上（不播过渡），下一帧再滑到原位
      this.$nextTick(function () {
        setTimeout(function () { self.entering = false }, 40)
      })
    },
    backTo(i) {
      if (i < this.cur) this.go(i)
    },
    prev() {
      if (this.cur > 0) this.go(this.cur - 1)
    },
    next() {
      if (this.cur === this.steps.length - 1) {
        this.$emit('done', {
          name: this.name.trim(),
          color: this.color,
          partnerName: this.pname.trim() || 'TA',
          partnerColor: this.pcolor,
          relation: this.relation,
          demo: this.demo
        })
        return
      }
      if (this.cur === 0 && !this.name.trim()) {
        toast('先写一个自己的名字')
        this.focusAt = -1
        this.$nextTick(() => { this.focusAt = 0 })
        return
      }
      this.go(this.cur + 1)
    }
  }
}
</script>
