<!-- 备份与恢复：把本机全部记录打包成一份云端快照，生成一条「备份链接」。
     换手机或误删时，把链接粘进「恢复」就能把缺的内容补回来（合并式，不会删本机已有内容）。
     照片本体不在备份里（只带引用），恢复要在同一个配对空间内照片才显示得出来。 -->
<template>
  <view class="bk">
    <view class="bk-box">
      <text class="bk-bt">生成备份链接</text>
      <text class="bk-p">文字记录、心情、封存和关键记录存一份到云端，生成一条恢复链接。</text>
      <view class="bk-gen" role="button" :aria-busy="busyGen ? 'true' : 'false'" @tap="gen">
        <text>{{ busyGen ? '正在打包…' : link ? '重新生成链接' : '生成备份链接' }}</text>
      </view>
      <template v-if="link">
        <view class="bk-link">
          <text class="bk-link-t">{{ link }}</text>
        </view>
        <view class="bk-copy" role="button" @tap="copyLink"><text>复制链接</text></view>
        <text class="bk-warn">链接带着读取密钥，只发给你自己。重新生成会替换旧链接。</text>
      </template>
    </view>

    <view class="bk-box">
      <text class="bk-bt">恢复备份</text>
      <view class="bk-fld">
        <input class="bk-fld-in" v-model="restLink" placeholder="粘贴备份链接" aria-label="备份链接" :maxlength="120" confirm-type="done" />
      </view>
      <view class="bk-restore" role="button" :aria-busy="busyRes ? 'true' : 'false'" @tap="restore">
        <text>{{ busyRes ? '正在恢复…' : '恢 复 备 份' }}</text>
      </view>
      <text class="bk-warn">恢复是合并式的：备份里缺的补进来，本机已有的内容不会被删。照片要在同一个配对空间里才显示得出来。</text>
    </view>
  </view>
</template>

<script>
import { S, toast } from '../js/store.js'
import { createBackup, restoreFromLink } from '../js/backup.js'

export default {
  name: 'BackupSheet',
  emits: ['close'],
  data() {
    return { link: '', restLink: '', busyGen: false, busyRes: false }
  },
  methods: {
    gen() {
      if (this.busyGen) return
      this.busyGen = true
      createBackup()
        .then((d) => {
          this.link = d.link
          toast('备份链接生成好了')
        })
        .catch((e) => {
          toast((e && e.msg) || '备份没成功，稍后再试')
        })
        .then(() => { this.busyGen = false })
    },
    copyLink() {
      uni.setClipboardData({
        data: this.link,
        // #ifdef H5
        // 网页版复制后自带提示，不用再弹一个
        // #endif
        // #ifndef H5
        success() { toast('链接已复制') },
        // #endif
        fail() { toast('没复制上，手动选中链接复制') }
      })
    },
    restore() {
      if (this.busyRes) return
      // 粘贴时可能带进换行/空格（显示换行被一起复制等），统一去掉
      const link = this.restLink.trim().replace(/\s+/g, '')
      if (!link) { toast('先粘贴备份链接'); return }
      this.busyRes = true
      restoreFromLink(link)
        .then((r) => {
          toast('恢复完成：补了 ' + r.added + ' 条，更新 ' + r.updated + ' 条')
          this.restLink = ''
          this.$emit('close')
        })
        .catch((e) => {
          toast((e && e.msg) || '恢复没成功，稍后再试')
        })
        .then(() => { this.busyRes = false })
    }
  }
}
</script>
