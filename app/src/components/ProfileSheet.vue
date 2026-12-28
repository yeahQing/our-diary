<!-- 我的资料：头像、专属色、关系。从「我们」页点自己的头像弹出来；
     改动即存本机，登录状态下同时推上云端，TA 那边靠轮询自动跟过来。 -->
<template>
  <view class="psf">
    <text class="psf-h">昵称</text>
    <view class="app-field" :class="{ 'is-focus': nf }">
      <input
        class="app-field-in"
        v-model="nickDraft"
        placeholder="写一个名字"
        aria-label="昵称"
        :maxlength="12"
        confirm-type="done"
        @focus="nf = true"
        @blur="nf = false; saveNick()"
        @confirm="saveNick"
      />
    </view>

    <text class="psf-h">头像</text>
    <view class="us-avpick">
      <view
        class="us-avp"
        :class="{ on: (S.profile.avatar || '') === '' }"
        role="radio"
        :aria-checked="(S.profile.avatar || '') === '' ? 'true' : 'false'"
        aria-label="用名字开头的字"
        @tap="setAvatar('')"
      ><text class="us-avp-tx">{{ shortName(selfId()) }}</text></view>
      <!-- #ifndef MP-WEIXIN -->
      <view
        v-for="a in AVATARS"
        :key="a.id"
        class="us-avp"
        :class="{ on: S.profile.avatar === a.id }"
        role="radio"
        :aria-checked="S.profile.avatar === a.id ? 'true' : 'false'"
        :aria-label="a.name"
        @tap="setAvatar(a.id)"
      ><view class="us-avp-face" v-html="face(a.id)"></view></view>
      <!-- #endif -->
    </view>

    <text class="psf-h">专属色</text>
    <view class="us-pal">
      <view
        v-for="(c, i) in ALL_COLORS"
        :key="c[0]"
        class="us-pali"
        :class="{ on: S.profile.color === i }"
        role="radio"
        :aria-checked="S.profile.color === i ? 'true' : 'false'"
        :aria-label="c[0]"
        @tap="setColor(i)"
      ><view class="us-pali-dot" :style="{ background: c[1] }"></view></view>
    </view>
    <text class="us-palname">{{ (ALL_COLORS[S.profile.color] || ALL_COLORS[0])[0] }}</text>

    <text class="psf-h">关系</text>
    <view class="us-chips">
      <view
        v-for="r in RELATIONS"
        :key="r"
        class="us-chip"
        :class="{ 'is-on': curRel === r && !pendingMine, 'is-pending': pendingMine === r, 'is-locked': !!pendingTheirs }"
        role="radio"
        :aria-checked="curRel === r ? 'true' : 'false'"
        @tap="relTap(r)"
      ><text>{{ r }}</text><text v-if="pendingMine === r" class="us-chip-tag">待 TA 同意</text></view>
    </view>
    <text v-if="pendingMine" class="psf-hint">已提议改为「{{ pendingMine }}」，等 TA 同意后生效；再点一次可撤回。</text>
    <text v-else-if="pendingTheirs" class="psf-hint">TA 提议改为「{{ pendingTheirs }}」，去「我们」页同意或拒绝后才能再改。</text>
    <text v-else class="psf-hint">改关系要 TA 同意才会生效：点一个新关系是提议，TA 同意后两个人一起换过去。</text>
  </view>
</template>

<script>
import { S, selfId, shortName, touch, toast } from '../js/store.js'
import { ALL_COLORS, RELATIONS } from '../js/theme.js'
import { AVATARS, avatarArt } from '../js/avatars.js'
import { auth, proposeRelation } from '../js/auth.js'
import { pushProfileNow } from '../js/sync.js'

export default {
  name: 'ProfileSheet',
  data() {
    return { S, ALL_COLORS, RELATIONS, AVATARS, auth, busyRel: false, nickDraft: S.profile.name || '', nf: false, nickTimer: 0 }
  },
  watch: {
    /* 昵称停止输入 0.7 秒自动保存（失焦也会存，双保险） */
    nickDraft() {
      clearTimeout(this.nickTimer)
      this.nickTimer = setTimeout(() => { this.saveNick() }, 700)
    }
  },
  beforeUnmount() {
    clearTimeout(this.nickTimer)
  },
  computed: {
    /* 双方已同意的当前关系 */
    curRel() { return S.profile.relation },
    /* 我提出、还没被同意的提议 */
    pendingMine() {
      return S.profile.relationPending && S.profile.relationBy === auth.uid ? S.profile.relationPending : ''
    },
    /* TA 提出、等我处理的提议 */
    pendingTheirs() {
      return S.profile.relationPending && S.profile.relationBy && S.profile.relationBy !== auth.uid ? S.profile.relationPending : ''
    }
  },
  methods: {
    selfId,
    shortName,
    face(id) { return avatarArt(id) },
    /* 昵称：本机名字和云端昵称是同一个东西，改完两边一起更新（失焦/确认/停顿都会保存） */
    saveNick() {
      clearTimeout(this.nickTimer)
      this.nf = false
      const v = this.nickDraft.trim()
      if (!v) { this.nickDraft = S.profile.name || ''; return }
      if (v === S.profile.name) return
      S.profile.name = v
      touch('profile')
      toast('昵称已改为「' + v + '」')
      this.pushProfile()
    },
    setAvatar(id) {
      S.profile.avatar = id
      touch('profile')
      this.pushProfile()
    },
    setColor(i) {
      S.profile.color = i
      touch('profile')
      this.pushProfile()
    },
    /* 关系：点新值 = 提议（要 TA 同意）；点自己提的同一个 = 撤回；TA 有待处理的提议时不能提 */
    async relTap(r) {
      if (this.busyRel) return
      if (this.pendingTheirs) { toast('先去「我们」页处理 TA 的提议'); return }
      if (!auth.on || !auth.paired) {
        // 没配对：没有对方，本地直接改（配对后会播种到云端）
        S.profile.relation = r
        S.profile.relationPending = ''
        touch('profile')
        toast('关系已改为「' + r + '」')
        return
      }
      this.busyRel = true
      try {
        const d = await proposeRelation(r)
        S.profile.relation = d.relation
        S.profile.relationPending = d.pending || ''
        S.profile.relationBy = d.pending ? auth.uid : ''
        if (d.pending) {
          if (d.pending === r) toast('已提议改为「' + r + '」，等 TA 同意')
          else toast('已撤回，改成提议「' + r + '」')
        } else {
          toast('已撤回提议，关系保持「' + d.relation + '」')
        }
        touch('profile')
      } catch (e) {
        toast((e && e.msg) || '没改成，稍后再试')
      } finally {
        this.busyRel = false
      }
    },
    /* 资料推上云端（昵称/专属色/头像一起）；没登录就什么都不做。
       推送和失败补推都由同步引擎负责（它会记住「还有改动没推上去」） */
    pushProfile() {
      pushProfileNow()
    }
  }
}
</script>
