/* 爱同框 · 数据层
   这台手机上保存着两样东西：自己写的分享，和从云端同步过来的对方的分享。
   每一条分享都有全局不重复的编号、作者编号和版本号（rev），两台设备靠这些编号互相比对，
   谁的版本号新就听谁的，不会出现两条记录冲突。

   存储方式（都放在 uni 的本地存储里）：
     diary.profile       我和 TA 的资料
     diary.days          每一天的状态（谁封存了、心情、关键记录；每档带 rev）
     diary.m.YYYY-MM     每个月的分享，按月分片，写入时只动发生变化的那一个月
   写入会先落本机，再通过同步钩子（setSyncHook）把脏数据交给 sync.js 推云端。 */
import { reactive } from 'vue'
import { keyOf, dateOf, monthOf, clock, rid, WEEK } from './util'
import { initTheme, RELATIONS, pal, ALL_COLORS } from './theme'
import { MOODS, MOOD_EMOJI } from './moods'

const K = { profile: 'diary.profile', days: 'diary.days', mk: 'diary.m.' }

function read(key, fb) {
  try {
    const v = uni.getStorageSync(key)
    return v === '' || v == null ? fb : v
  } catch (e) {
    return fb
  }
}
function write(key, v) {
  try {
    uni.setStorageSync(key, v)
    return true
  } catch (e) {
    return false
  }
}
function monthKeys() {
  try {
    return (uni.getStorageInfoSync().keys || []).filter(function (k) { return k.indexOf(K.mk) === 0 })
  } catch (e) {
    return []
  }
}

export const S = reactive({
  ready: false,
  profile: null,      // { selfId, name, color, avatar, partnerId, partnerName, partnerColor, partnerAvatar, relation, relationPending, relationBy, since, setup }
  days: {},           // 'YYYY-MM-DD' → { p: { 编号: { sealed, mood, moodSet } }, keys, backfill, weather }
  months: {},         // 'YYYY-MM' → [ 分享 ]
  viewer: 'me',       // 'me'：以自己的身份使用；'them'：把这台手机当成 TA 的来用（仅用于试用）
  page: 0,
  toasts: [],
  save: { s: 'saved', text: '都已保存到本机', at: Date.now() }
})

/* ---------- 启动 ---------- */
export function init() {
  initTheme()
  loadLocal()
  S.ready = true
}
/* 从本机存储读出「当前账号」这一份数据。启动时读一次；切换账号后存储里已经换成
   另一个账号的数据，要再读一次 */
function loadLocal() {
  const p = read(K.profile, null)
  if (p && p.v === 1 && p.selfId) {
    S.profile = p
    // 老数据缺的字段：补上默认值，避免后面读 undefined
    if (S.profile.avatar === undefined) S.profile.avatar = ''
    if (S.profile.partnerAvatar === undefined) S.profile.partnerAvatar = ''
    if (S.profile.relationPending === undefined) S.profile.relationPending = ''
    if (S.profile.relationBy === undefined) S.profile.relationBy = ''
    if (S.profile.relationAck === undefined) S.profile.relationAck = ''
  } else {
    S.profile = {
      v: 1, uid: '', selfId: rid(), name: '', color: 0, avatar: '',
      partnerId: 'p' + rid(), partnerName: '', partnerColor: 0, partnerAvatar: '',
      relation: RELATIONS[0], relationPending: '', relationBy: '', relationAck: '',
      since: keyOf(new Date()), setup: false
    }
  }
  // 老资料没有 uid（账号归属戳）：undefined 补成空串，登录时由 home.vue 打上
  if (S.profile.uid === undefined) S.profile.uid = ''
  S.days = read(K.days, {}) || {}
  S.months = {}
  monthKeys().forEach(function (k) {
    const arr = read(k, [])
    // 演示记录功能已移除：老版本存进来的演示条目在这里一次性清掉（它们不会上云，也没有清理入口了）
    const kept = Array.isArray(arr) ? arr.filter(function (e) { return !e.demo }) : []
    if (kept.length !== (arr || []).length) write(k, kept)
    S.months[k.slice(K.mk.length)] = kept
  })
}

/* 第一次进入填完资料 */
export function finishSetup(o) {
  Object.assign(S.profile, o)
  S.profile.setup = true
  S.profile.since = keyOf(new Date())
  touch('profile')
}

/* 已注册的账号在本机还没有资料时：直接用云端身份建一份 setup 完成的资料，
   不用再走引导——昵称/专属色/头像都是云端现成的，记录靠冷启动全量拉取回来 */
export function restoreProfileFromCloud(uid, name, color, avatar) {
  S.profile = {
    v: 1, uid: uid || '', selfId: rid(), name: name || '', color: color | 0, avatar: avatar || '',
    partnerId: 'p' + rid(), partnerName: '', partnerColor: 0, partnerAvatar: '',
    relation: RELATIONS[0], relationPending: '', relationBy: '', relationAck: '',
    since: keyOf(new Date()), setup: true
  }
  touch('profile')
}

/* ---------- 账号归属 ----------
   本机这份数据（资料/记录/日状态/同步进度）永远只属于一个账号，profile.uid 是归属戳。
   换账号登录不删任何东西：上一个账号的数据逐个键搬进它的归档（diary.acct.<uid>.<原键名>），
   等它再登录时原样搬回来。没配对的账号记录只存在本机，删了就真没了。 */
const ACCT = 'diary.acct.'
const LIVE_KEYS = [K.profile, K.days, 'diary.sync', 'diary.sync.dirty', 'diary.sync.boot']
function isLive(k) { return k.indexOf(K.mk) === 0 || LIVE_KEYS.indexOf(k) >= 0 }
function liveKeys() {
  try { return (uni.getStorageInfoSync().keys || []).filter(isLive) } catch (e) { return [] }
}
function removeKey(k) { try { uni.removeStorageSync(k) } catch (e) { } }
function clearLocal() { liveKeys().forEach(removeKey) }
/* 把本机当前这份数据搬到 owner 的归档里。中途写不进去就原样搬回来，返回 false */
function stashLocal(owner) {
  const pre = ACCT + owner + '.'
  const moved = []
  const keys = liveKeys()
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i]
    if (!write(pre + k, uni.getStorageSync(k))) {
      moved.forEach(function (m) { write(m, uni.getStorageSync(pre + m)); removeKey(pre + m) })
      return false
    }
    removeKey(k)
    moved.push(k)
  }
  return true
}
/* 把 uid 归档里的数据搬回本机。资料键放最后：中途失败时本机仍是「没有资料」的状态，下次还能重试 */
function unstashLocal(uid) {
  const pre = ACCT + uid + '.'
  let keys
  try { keys = (uni.getStorageInfoSync().keys || []).filter(function (k) { return k.indexOf(pre) === 0 }) } catch (e) { keys = [] }
  const prof = pre + K.profile
  keys.sort(function (a, b) { return (a === prof ? 1 : 0) - (b === prof ? 1 : 0) })
  keys.forEach(function (ak) {
    if (write(ak.slice(pre.length), uni.getStorageSync(ak))) removeKey(ak)
  })
  return keys.length > 0
}

/* 登录成 uid：让本机数据换到这个账号名下。启动（会话恢复）和登录成功后各调一次。
   返回 { ok, has, adopted }：has = 本机现在有一份设置好的资料，可以直接用；
   adopted = 这份数据是老版本留下的（没有归属戳），这次被当前账号认领；
   ok = false 表示上一个账号的数据没能归档（本机存储写不进去）——为了不弄丢它，这次没有切换 */
export function switchAccount(uid) {
  if (!uid) return { ok: true, has: !!S.profile.setup, adopted: false }
  flush()                       // 当前这份还没落盘的改动先写进去，再动存储
  clearTimeout(timer)
  timer = 0
  dirty.profile = dirty.days = false
  Object.keys(dirty.m).forEach(function (mk) { delete dirty.m[mk] })
  const owner = S.profile.uid || ''
  if (S.profile.setup && !owner) {
    // 老版本存的资料没有归属戳：这台手机上的数据就是当时登录的那个账号的，补上
    S.profile.uid = uid
    touch('profile')
    return { ok: true, has: true, adopted: true }
  }
  if (owner === uid) return { ok: true, has: !!S.profile.setup, adopted: false }
  if (owner && !stashLocal(owner)) return { ok: false, has: !!S.profile.setup, adopted: false }
  clearLocal()
  const back = unstashLocal(uid)
  loadLocal()
  return { ok: true, has: back && !!S.profile.setup, adopted: false }
}

/* ---------- 人 ---------- */
export function selfId() { return S.profile.selfId }
export function otherId() { return S.profile.partnerId }
/* 当前以谁的身份在用这台手机 */
export function actor() { return S.viewer === 'them' ? otherId() : selfId() }
export function nameOf(id) { return id === S.profile.partnerId ? S.profile.partnerName : S.profile.name }
export function shortName(id) { return (nameOf(id) || '?').charAt(0) }
export function colorOf(id, dark) {
  // 两个人共用同一张 16 色板，云端只同步序号：对方设备上看到的颜色 = 自己选的那一个
  const i = id === S.profile.partnerId ? S.profile.partnerColor : S.profile.color
  return pal(ALL_COLORS, i | 0, dark)
}
/* 这个人的内置头像 id（空 = 没选，用名字首字） */
export function avatarOf(id) {
  return id === S.profile.partnerId ? (S.profile.partnerAvatar || '') : (S.profile.avatar || '')
}
/* 页面根节点上的专属色：--me 是当前使用者的颜色（靠右的一侧），--them 是对方的 */
export function personStyle(dark) {
  const a = actor(), b = a === S.profile.partnerId ? S.profile.selfId : S.profile.partnerId
  const ca = colorOf(a, dark), cb = colorOf(b, dark)
  return { '--me': ca, '--them': cb, '--me-soft': ca + '22', '--them-soft': cb + '22' }
}
export function setViewer(v) {
  S.viewer = v === 'them' ? 'them' : 'me'
}

/* ---------- 日 ---------- */
export function info(key) {
  const d = dateOf(key)
  return { key: key, y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), week: WEEK[d.getDay()] }
}
export function ensureDay(key) {
  let d = S.days[key]
  if (!d) {
    d = S.days[key] = { p: {}, keys: null, backfill: false, weather: '', todos: {} }
  }
  if (!d.todos) d.todos = {}
  return d
}
export function person(key, id) {
  const d = ensureDay(key)
  return d.p[id] || (d.p[id] = { sealed: false, mood: 3, moodSet: false })
}
/* 只读取某个人在某一天的状态，不创建数据（给界面显示用） */
export function peek(key, id) {
  const d = S.days[key]
  return (d && d.p[id]) || { sealed: false, mood: 3, moodSet: false }
}
export function day(key) { return S.days[key] || null }

/* ---------- 同步钩子 ----------
   写操作落本机后，把「哪里变了」交给 sync.js（由它决定何时推云端）。 */
let syncHook = null
export function setSyncHook(fn) { syncHook = fn }
function emit(kind, payload) {
  if (syncHook) syncHook(kind, payload)
}

export function setSealed(key, id, v) {
  const p = person(key, id)
  p.sealed = !!v
  p.rev = (p.rev || 0) + 1
  touch('days')
  emit('daystate', { day: key, localId: id })
}
export function setMood(key, id, m) {
  const p = person(key, id)
  p.mood = m
  p.moodSet = true
  p.rev = (p.rev || 0) + 1
  touch('days')
  emit('daystate', { day: key, localId: id })
}
export function keysOf(key) {
  const d = S.days[key]
  return d && d.keys && d.keys.length ? d.keys : null
}
export function setKeys(key, arr) {
  const d = ensureDay(key)
  d.keys = arr.slice()
  d.keysRev = (d.keysRev || 0) + 1
  touch('days')
  emit('daykeys', { day: key })
}
export function weatherOf(key) {
  const d = S.days[key]
  return d ? d.weather : ''
}

/* ---------- 每日待办 ----------
   一天一人一份清单：{ items: [{id, text, done}], rev }。
   自己的能改；TA 的清单只读（TA 在 TA 的手机上改，同步过来）。 */
export function todosOf(key, id) {
  const d = S.days[key]
  return (d && d.todos && d.todos[id]) || { items: [], rev: 0 }
}
export function setTodos(key, id, items) {
  const d = ensureDay(key)
  const cur = d.todos[id] || { items: [], rev: 0 }
  d.todos[id] = { items: items.slice(), rev: (cur.rev || 0) + 1 }
  touch('days')
  emit('todos', { day: key, localId: id })
  return d.todos[id]
}

/* ---------- 分享 ---------- */
function monthArr(mk) {
  return S.months[mk] || (S.months[mk] = [])
}
export function entriesOfMonth(mk) {
  return S.months[mk] || []
}
export function entriesOf(key) {
  return entriesOfMonth(monthOf(key)).filter(function (e) { return e.k === key })
}
export function allEntries() {
  const out = []
  Object.keys(S.months).forEach(function (mk) { out.push.apply(out, S.months[mk]) })
  return out.sort(function (a, b) { return a.t - b.t })
}
export function findEntry(id) {
  for (const mk in S.months) {
    const arr = S.months[mk]
    for (let i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]
  }
  return null
}
/* 新写一条分享。作者就是当前的使用者 */
export function addEntry(o) {
  const now = o.t || Date.now()
  const key = o.k || keyOf(new Date(now))
  const e = {
    id: rid(), by: actor(), k: key, t: now, hm: clock(now),
    type: o.type || (o.photos && o.photos.length ? 'image' : o.voice ? 'voice' : 'text'),
    text: o.text || '', photos: o.photos || [], dur: o.dur || 0, bars: o.bars || null,
    audio: o.audio || '', late: 0, rev: 1
  }
  const arr = monthArr(monthOf(key))
  arr.push(e)
  arr.sort(function (a, b) { return a.t - b.t })
  ensureDay(key)
  touch('m', monthOf(key))
  emit('entry', { cid: e.id })
  return e
}
export function patchEntry(id, patch) {
  const e = findEntry(id)
  if (!e) return null
  Object.assign(e, patch)
  e.rev = (e.rev || 1) + 1
  touch('m', monthOf(e.k))
  emit('entry', { cid: id })
  return e
}
/* 恢复备份用：按原样插回一条历史记录（不产生新版本、不走同步钩子） */
export function insertEntry(e) {
  ensureDay(e.k)
  const arr = monthArr(monthOf(e.k))
  arr.push(e)
  arr.sort(function (a, b) { return a.t - b.t })
  touch('m', monthOf(e.k))
  return e
}

/* 有分享的日子，按日期升序 */
export function dayList() {
  const seen = {}
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) { seen[e.k] = (seen[e.k] || 0) + 1 })
  })
  return Object.keys(seen).sort().map(function (k) { return info(k) })
}
export function countOf(key) {
  return entriesOfMonth(monthOf(key)).reduce(function (n, e) { return n + (e.k === key ? 1 : 0) }, 0)
}
export function photosOf(key) {
  const out = []
  entriesOf(key).forEach(function (e) { (e.photos || []).forEach(function (p) { out.push(p) }) })
  return out
}
export function stats() {
  let entries = 0, mine = 0, photos = 0, days = 0
  const seen = {}
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) {
      entries++
      if (e.by === S.profile.selfId) mine++
      photos += (e.photos || []).length
      if (!seen[e.k]) { seen[e.k] = 1; days++ }
    })
  })
  return { entries: entries, mine: mine, photos: photos, days: days }
}

/* ---------- 关键记录 ----------
   正式版的设想是由 AI 从当天的分享里提炼。现在还没有接 AI，这里按规则挑出几条较长的分享。 */
export function genKeys(key) {
  const list = entriesOf(key)
  const pool = list.filter(function (e) { return e.text }).slice().sort(function (a, b) { return b.text.length - a.text.length })
  const other = otherId(), used = {}, out = []
  const order = [other, selfId(), other]
  order.forEach(function (id) {
    const e = pool.filter(function (x) { return x.by === id && !used[x.id] })[0]
    if (!e) return
    used[e.id] = 1
    out.push(e.text.replace(/[！!。，]+$/, '').slice(0, 26))
  })
  // 没有可提炼的就返回空——「这一天还没有可提炼的内容」只是界面上的占位话，
  // 不能当成真的关键记录存库上云
  return out
}

/* ---------- 清空 ---------- */
export function clearAll() {
  // 已上过云端的条目先记下删除标记，清空后由 sync 推给云端（对方那边也会消失）
  const tombs = []
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) {
      tombs.push({ cid: e.id, day: e.k, rev: e.rev || 1 })
    })
  })
  emit('clearAll', { entries: tombs })
  Object.keys(S.months).forEach(function (mk) { touch('m', mk) })
  S.days = {}
  S.months = {}
  touch('profile')
  touch('days')
}

/* ---------- 写入本机 ---------- */
const dirty = { profile: false, days: false, m: {} }
let timer = 0, savedTimer = 0
function saving() {
  clearTimeout(savedTimer)
  S.save.s = 'saving'
  S.save.text = '保存中'
}
export function saved() {
  clearTimeout(savedTimer)
  savedTimer = setTimeout(function () {
    S.save.s = 'saved'
    S.save.at = Date.now()
    S.save.text = agoText()
  }, 900)
}
export function agoText() {
  const s = Math.floor((Date.now() - S.save.at) / 1000)
  if (s < 10) return '刚刚已保存'
  if (s < 60) return s + ' 秒前保存'
  return Math.floor(s / 60) + ' 分钟前保存'
}
/* 数据有变化：记下哪一部分变了，稍后一起写入 */
export function touch(part, mk) {
  if (part === 'profile') dirty.profile = true
  else if (part === 'days') dirty.days = true
  else dirty.m[mk] = true
  saving()
  clearTimeout(timer)
  timer = setTimeout(flush, 500)
}
export function flush() {
  clearTimeout(timer)
  timer = 0
  let ok = true
  // 写成功才清脏标记；失败的部分留在清单里，下一次 touch/flush 再试（清了就再也救不回来了）
  if (dirty.profile) { if (write(K.profile, S.profile)) dirty.profile = false; else ok = false }
  if (dirty.days) { if (write(K.days, S.days)) dirty.days = false; else ok = false }
  Object.keys(dirty.m).forEach(function (mk) {
    let good = true
    if (!S.months[mk].length) {
      try { uni.removeStorageSync(K.mk + mk) } catch (e) { good = false }
    } else {
      good = write(K.mk + mk, S.months[mk])
    }
    if (good) delete dirty.m[mk]
    else ok = false
  })
  if (ok) saved()
  else {
    S.save.s = 'local'
    S.save.text = '没能写进本机存储'
  }
}
setInterval(function () {
  if (S.save.s === 'saved') S.save.text = agoText()
}, 1000)

/* ---------- 轻提示 ---------- */
export function liveToasts() {
  return S.toasts.filter(function (t) { return !t.gone })
}
function arm(t, ms) {
  clearTimeout(t.tm)
  t.bar = (t.bar || 0) + 1
  t.dur = ms
  t.tm = setTimeout(function () { dismiss(t, 0) }, ms)
}
/* toast('文字') 或 toast({ text, undone, undo, life, onUndo }) */
export function toast(msg) {
  const o = typeof msg === 'string' ? { text: msg } : msg
  const t = {
    id: rid(), text: o.text || '', undone: o.undone || '已撤销', undo: o.undo || '撤销',
    hasUndo: !!o.onUndo, onUndo: o.onUndo || null, undoing: false,
    gone: false, out: '', dir: 0, pre: true, x: 0, op: 1, dur: o.life || 4500, bar: 0
  }
  S.toasts.push(t)
  const live = liveToasts()
  if (live.length > 3) dismiss(live[0], 0, true)
  arm(t, t.dur)
  return t
}
export function dismiss(t, dir, quiet) {
  if (t.gone) return
  t.gone = true
  t.dir = dir || 0
  t.out = quiet ? 'now' : dir ? 'swipe' : 'fade'
  clearTimeout(t.tm)
  const i = S.toasts.indexOf(t)
  if (i >= 0) setTimeout(function () {
    const j = S.toasts.indexOf(t)
    if (j >= 0) S.toasts.splice(j, 1)
  }, quiet ? 0 : 340)
}
export function undoToast(t) {
  if (t.undoing || t.gone) return
  t.undoing = true
  if (t.onUndo) t.onUndo()
  arm(t, 2000)
}

export { MOODS, MOOD_EMOJI, RELATIONS }
