<!-- 今日待办：一天一人一份清单。自己的能增删勾选；TA 的只读（TA 在 TA 的手机上改，同步过来）。
     数据在 store.js 的 days[day].todos[localId]，同步走 sync.js 的 todos 类型（rev 合并）。
     本会话内的折叠状态只是界面态，不落库。 -->
<template>
  <view class="todo">
    <view class="todo-hd" role="button" :aria-expanded="open ? 'true' : 'false'" @tap="open = !open">
      <text class="todo-t">今日待办</text>
      <text class="todo-n">{{ doneCount }}/{{ myItems.length }}</text>
      <view class="todo-arrow" :class="{ up: open }" aria-hidden="true" v-html="CHEV"></view>
    </view>

    <view v-show="open" class="todo-bd">
      <!-- 我的清单：可编辑 -->
      <view v-for="it in myItems" :key="it.id" class="todo-li">
        <view class="todo-ck" :class="{ on: it.done }" role="checkbox" :aria-checked="it.done ? 'true' : 'false'" :aria-label="it.text" @tap="toggle(it)">
          <view v-if="it.done" class="todo-ck-dot" v-html="CHECK"></view>
        </view>
        <text class="todo-tx" :class="{ done: it.done }">{{ it.text }}</text>
        <AppIcon class="todo-x" name="x12" color="ink" aria-label="删除这条待办" @tap="remove(it)" />
      </view>
      <view v-if="!myItems.length" class="todo-empty">
        <text>加一条今天要做的事</text>
      </view>
      <view class="todo-add" v-if="myItems.length < 20">
        <input
          class="todo-add-in"
          v-model="draft"
          placeholder="添加一条待办"
          aria-label="添加待办"
          :maxlength="100"
          confirm-type="done"
          @confirm="add"
        />
        <view v-if="draft.trim()" class="todo-add-btn" role="button" aria-label="添加" @tap="add"><text>添加</text></view>
      </view>
      <text v-else class="todo-warn">一条清单最多 20 项，先完成几条吧</text>

      <!-- TA 的清单：只读 -->
      <view class="todo-them-h">
        <text>{{ otherName }} 的待办</text>
      </view>
      <view v-if="themItems.length">
        <view v-for="it in themItems" :key="it.id" class="todo-li is-ro">
          <view class="todo-ck" :class="{ on: it.done, ro: true }" aria-hidden="true">
            <view v-if="it.done" class="todo-ck-dot" v-html="CHECK"></view>
          </view>
          <text class="todo-tx" :class="{ done: it.done }">{{ it.text }}</text>
        </view>
      </view>
      <view v-else class="todo-empty">
        <text>{{ otherName }} 还没有添加待办</text>
      </view>
    </view>
  </view>
</template>

<script>
import AppIcon from './AppIcon.vue'
import { S, selfId, otherId, nameOf, todosOf, setTodos, toast } from '../js/store.js'
import { keyOf } from '../js/util.js'

const CHECK = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M5 13 L10 18 L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const CHEV = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M8 10 L12 14 L16 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

function rid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export default {
  name: 'TodoCard',
  components: { AppIcon },
  props: {
    dayKey: { type: String, required: true }
  },
  data() {
    return { CHECK, CHEV, open: true, draft: '' }
  },
  computed: {
    me() { return S.viewer === 'them' ? S.profile.partnerId : S.profile.selfId },
    them() { return S.viewer === 'them' ? S.profile.selfId : S.profile.partnerId },
    myItems() { return todosOf(this.dayKey, this.me).items || [] },
    themItems() { return todosOf(this.dayKey, this.them).items || [] },
    doneCount() { return this.myItems.filter(function (i) { return i.done }).length },
    otherName() { return nameOf(this.them) || 'TA' }
  },
  methods: {
    selfId,
    otherId,
    /* 保存一份新清单（rev 由 setTodos 递增，同步引擎推上去） */
    save(items) {
      setTodos(this.dayKey, this.me, items)
    },
    toggle(it) {
      this.save(this.myItems.map(function (x) {
        return x.id === it.id ? { id: x.id, text: x.text, done: !x.done } : x
      }))
    },
    remove(it) {
      this.save(this.myItems.filter(function (x) { return x.id !== it.id }))
    },
    add() {
      const v = this.draft.trim()
      if (!v) return
      if (this.myItems.some(function (x) { return x.text === v })) { toast('这条已经在清单里了'); return }
      this.save(this.myItems.concat([{ id: rid(), text: v, done: false }]))
      this.draft = ''
    }
  }
}
</script>
