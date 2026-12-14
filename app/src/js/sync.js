/* 云端同步引擎。
   数据仍然是先写本机（store.js），写入时通过同步钩子把「哪里脏了」记到待办清单；
   本清单定期推到云端（push），再拉回来对方和自己其它设备的改动（pull）合并进本机。
   规则：
   - 演示记录（demo）永不上云；「以 TA 的身份查看」下的写入不入队。
   - 每档数据都带 rev，谁的新听谁的（rev 大者胜），同一台设备重复推送幂等。
   - 照片/语音先传成云端 media id，对方按需下载缓存；demo 的渐变照片不传。
   - 日状态（封存/心情）只推本机账号自己的那一档；对方的档靠 pull 合并。 */
import { reactive } from 'vue'
import { api, cloud } from './cloud.js'
import { auth, refreshPair } from './auth.js'
import { S, findEntry, ensureDay, person, touch, saved, setSyncHook } from './store.js'
import { monthOf } from './util.js'

export const sync = reactive({
  pend: 0,            // 还没推上云端的本机改动数
  last: 0,            // 已经同步到哪了（服务器时钟）
  busy: false,
  err: '',            // 最近一次同步错误（空 = 正常）
  notice: 0,          // 对方发来、还没看过的新记录数
  on: false           // 轮询是否在跑
})

/* ---- 本机持久化 ---- */
const ST = 'diary.sync'
const DT = 'diary.sync.dirty'
const BOOT = 'diary.sync.boot'
let map = {}            // 本机人员id → 云端uid（selfId→我的uid，partnerId→对方的uid）
let dirty = { entries: [], daysets: [], daykeys: [], tombs: [] }
const mediaCache = {}   // mid → dataURI / 本地文件路径（本会话内有效）

function loadState() {
  try {
    const s = uni.getStorageSync(ST) || {}
    map = s.map || {}
    sync.last = s.last || 0
  } catch (e) { }
  try { dirty = uni.getStorageSync(DT) || dirty } catch (e) { }
  countPend()
}
function saveState() {
  try { uni.setStorageSync(ST, { map, last: sync.last }) } catch (e) { }
}
function saveDirty() {
  try { uni.setStorageSync(DT, dirty) } catch (e) { }
  countPend()
}
function countPend() {
  sync.pend = dirty.entries.length + dirty.daysets.length + dirty.daykeys.length + dirty.tombs.length
}

function ready() {
  return cloud.on && auth.on && auth.paired && S.profile.setup && S.viewer !== 'them'
}

/* ---- 待办清单 ---- */
function markEntry(cid) {
  if (!ready() || dirty.entries.indexOf(cid) >= 0 || dirty.tombs.some(function (t) { return t.cid === cid })) return
  dirty.entries.push(cid)
  saveDirty()
  scheduleFlush()
}
function markDay(day) {
  // 只推本机账号自己的那一档
  if (!ready()) return
  const k = day + '|' + S.profile.selfId
  if (dirty.daysets.indexOf(k) >= 0) return
  dirty.daysets.push(k)
  saveDirty()
  scheduleFlush()
}
function markKeys(day) {
  if (!ready() || !hasReal(day) && day !== todayKey()) return
  if (dirty.daykeys.indexOf(day) >= 0) return
  dirty.daykeys.push(day)
  saveDirty()
  scheduleFlush()
}

function hasReal(day) {
  const arr = S.months[monthOf(day)] || []
  return arr.some(function (e) { return e.k === day && !e.demo })
}
function todayKey() {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/* store.js 写操作 → 这里 */
function onStoreChange(kind, p) {
  if (kind === 'entry') markEntry(p.cid)
  else if (kind === 'daystate') { if (p.localId === S.profile.selfId) markDay(p.day) }
  else if (kind === 'daykeys') markKeys(p.day)
  else if (kind === 'clearAll') {
    // 全部清空：把已上云的条目标删除（对方那边也会消失）
    (p.entries || []).forEach(function (t) {
      dirty.tombs.push({ cid: t.cid, day: t.day, rev: t.rev })
    })
    saveDirty()
    scheduleFlush()
  }
}

/* ---- 媒体 ---- */
function fileToB64(src) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.getFileSystemManager().readFile({
      filePath: src,
      encoding: 'base64',
      success: function (r) { resolve(r.data) },
      fail: function () { resolve('') }
    })
    return
    // #endif
    // #ifdef H5
    if (/^data:/.test(src)) { resolve(String(src).split(',')[1] || ''); return }
    fetch(src).then(function (r) { return r.blob() }).then(function (b) {
      const fr = new FileReader()
      fr.onload = function () { resolve(String(fr.result).split(',')[1] || '') }
      fr.onerror = reject
      fr.readAsDataURL(b)
    }).catch(reject)
    // #endif
    // #ifdef APP-PLUS
    plus.io.resolveLocalFileSystemURL(src, function (entry) {
      entry.file(function (file) {
        const reader = new plus.io.FileReader()
        reader.onloadend = function (e) { resolve(String(e.target.result).split(',')[1] || '') }
        reader.onerror = reject
        reader.readAsDataURL(file)
      }, reject)
    }, reject)
    // #endif
  })
}
function guessMime(src) {
  if (/^data:audio/.test(src)) return 'audio/mp3'
  if (/\.mp3$/i.test(src)) return 'audio/mp3'
  return 'image/jpeg'
}
async function uploadMedia(src, kind) {
  const data = await fileToB64(src)
  const r = await api('media', { action: 'put', kind: kind, mime: guessMime(src), data: data })
  return r.data.mid
}
function writeAppFile(name, b64) {
  return new Promise(function (resolve, reject) {
    plus.io.resolveLocalFileSystemURL('_doc/', function (dir) {
      dir.getFile(name, { create: true }, function (f) {
        f.createWriter(function (w) {
          w.onwrite = function () { resolve('_doc/' + name) }
          w.onerror = reject
          w.writeAsBinary(b64)
        }, reject)
      }, reject)
    }, reject)
  })
}
/* 拿到某个 media 的本地可用地址（H5 是 dataURI，App 语音落成文件） */
async function ensureMedia(mid, kind) {
  if (mediaCache[mid]) return mediaCache[mid]
  const r = await api('media', { action: 'get', mid: mid })
  const d = r.data
  // #ifdef H5
  mediaCache[mid] = 'data:' + d.mime + ';base64,' + d.data
  // #endif
  // #ifdef APP-PLUS
  if (kind === 'audio') mediaCache[mid] = await writeAppFile('m-' + mid + '.mp3', d.data)
  else mediaCache[mid] = 'data:' + d.mime + ';base64,' + d.data
  // #endif
  spreadMedia(mid)
  return mediaCache[mid]
}
/* 缓存到位后，把所有引用这个 media 的条目填上本地地址 */
function spreadMedia(mid) {
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) {
      (e.photos || []).forEach(function (p) { if (p.mid === mid && !p.src) p.src = mediaCache[mid] })
      if (e.amid === mid && !e.audio) e.audio = mediaCache[mid]
    })
  })
  touch('days')      // photos 上的 src 变了，让本机也存一份
}

/* ---- 推送 ---- */
let flushTimer = 0
function scheduleFlush() {
  clearTimeout(flushTimer)
  flushTimer = setTimeout(function () { flush().catch(function () { }) }, 2000)
}
async function uploadEntryMedias(e) {
  for (const p of (e.photos || [])) {
    if (!p.mid && p.src && !p.g) p.mid = await uploadMedia(p.src, 'photo')
  }
  if (e.audio && !e.amid && !e.demo) e.amid = await uploadMedia(e.audio, 'audio')
}
function buildItems() {
  const items = []
  const kept = { entries: [], daysets: [], daykeys: [], tombs: [] }
  for (const cid of dirty.entries) {
    const e = findEntry(cid)
    if (!e || e.demo) continue
    items.push({
      kind: 'entry', cid: cid, rev: e.rev || 1,
      data: { day: e.k, t: e.t, hm: e.hm, type: e.type, text: e.text || '', medias: (e.photos || []).map(function (p) { return p.mid }).filter(Boolean), amid: e.amid || '', dur: e.dur || 0, bars: e.bars || [], late: e.late || 0, rev: e.rev || 1, deleted: false }
    })
    kept.entries.push(cid)
  }
  for (const k of dirty.daysets) {
    const parts = k.split('|'), day = parts[0], localId = parts[1]
    const d = S.days[day], p = d && d.p[localId]
    if (!p) continue
    items.push({ kind: 'daystate', day: day, rev: p.rev || 1, data: { day: day, sealed: !!p.sealed, mood: p.mood || 3, moodSet: !!p.moodSet, rev: p.rev || 1 } })
    kept.daysets.push(k)
  }
  for (const day of dirty.daykeys) {
    const d = S.days[day]
    if (!d || !d.keys) continue
    items.push({ kind: 'daykeys', day: day, rev: d.keysRev || 1, data: { day: day, keys: d.keys, rev: d.keysRev || 1 } })
    kept.daykeys.push(day)
  }
  for (const t of dirty.tombs) {
    items.push({ kind: 'entry', cid: t.cid, rev: (t.rev || 1) + 1, data: { day: t.day, deleted: true, rev: (t.rev || 1) + 1 } })
    kept.tombs.push(t)
  }
  return { items: items, kept: kept }
}
async function flush() {
  if (!ready() || sync.busy || sync.pend === 0) {
    // 没东西可推：如果是拉取合并留下的「保存中」，也要恢复成已保存
    if (sync.pend === 0 && S.save.s === 'saving') saved()
    return
  }
  sync.busy = true
  try {
    while (true) {
      const b = buildItems()
      if (!b.items.length) break
      // 先把条目引用的照片/语音传上去（条目里没有 mid 就先不上这条）
      for (const it of b.items) {
        if (it.kind !== 'entry' || it.data.deleted) continue
        const e = findEntry(it.cid)
        if (!e) continue
        const need = (e.photos || []).some(function (p) { return !p.mid && p.src }) || (e.audio && !e.amid)
        if (need) await uploadEntryMedias(e)
      }
      const b2 = buildItems()          // mid 补齐后再组一次
      const chunk = b2.items.slice(0, 100)
      if (!chunk.length) break
      const r = await api('sync', { action: 'push', items: chunk })
      sync.last = Math.max(sync.last, r.data.since || 0)
      // 发出去的才算送达；没进这一批的留在清单里
      const sentCids = chunk.filter(function (i) { return i.kind === 'entry' }).map(function (i) { return i.cid })
      dirty.entries = dirty.entries.filter(function (c) { return sentCids.indexOf(c) < 0 })
      const sentKeys = chunk.filter(function (i) { return i.kind === 'daykeys' }).map(function (i) { return i.day })
      dirty.daykeys = dirty.daykeys.filter(function (d) { return sentKeys.indexOf(d) < 0 })
      const sentDs = chunk.filter(function (i) { return i.kind === 'daystate' }).map(function (i) { return i.day + '|' + S.profile.selfId })
      dirty.daysets = dirty.daysets.filter(function (k) { return sentDs.indexOf(k) < 0 })
      const sentTombs = chunk.filter(function (i) { return i.data && i.data.deleted }).map(function (i) { return i.cid })
      dirty.tombs = dirty.tombs.filter(function (t) { return sentTombs.indexOf(t.cid) < 0 })
      saveDirty()
      saveState()
      if (b2.items.length <= 100) break
    }
    sync.err = ''
  } catch (e) {
    sync.err = (e && e.msg) || '同步失败，稍后重试'
  } finally {
    sync.busy = false
    countPend()
  }
  if (ready() && sync.pend === 0) pull().catch(function () { })
}

/* ---- 拉取与合并 ---- */
function uidToLocal(uid) {
  if (map[S.profile.selfId] === uid || uid === auth.uid) return S.profile.selfId
  if (map[S.profile.partnerId] === uid) return S.profile.partnerId
  return S.profile.partnerId
}
async function pull() {
  if (!ready() || sync.busy) return
  sync.busy = true
  try {
    const r = await api('sync', { action: 'pull', since: sync.last })
    const d = r.data
    const first = sync.last === 0
    const batchDays = {}
    let fromPartner = 0
    const partnerUid = (auth.partner && auth.partner.uid) || map[S.profile.partnerId]

    /* 条目 */
    for (const e of d.entries || []) {
      batchDays[e.day] = true
      if (e.deleted) { storeRemoveRemote(e); continue }
      const localId = uidToLocal(e.uid)
      const photos = (e.medias || []).map(function (mid) { return { mid: mid, src: mediaCache[mid] || '' } })
      const cur = findEntry(e.cid)
      if (!cur) {
        storeInsertRemote({
          id: e.cid, by: localId, k: e.day, t: e.t, hm: e.hm, type: e.type, text: e.text,
          photos: photos, amid: e.amid || '', dur: e.dur || 0, bars: e.bars || [], late: e.late || 0, rev: e.rev
        }, e.day)
        if (e.uid === partnerUid && !first) fromPartner++
        for (const p of photos) if (!p.src) ensureMedia(p.mid, 'photo').catch(function () { })
        if (e.amid) ensureMedia(e.amid, 'audio').catch(function () { })
      } else if ((e.rev || 0) > (cur.rev || 0)) {
        storeUpdateRemote(cur, e, photos)
        for (const p of photos) if (!p.src && p.mid) ensureMedia(p.mid, 'photo').catch(function () { })
        if (e.amid && !cur.audio) ensureMedia(e.amid, 'audio').catch(function () { })
      }
    }

    /* 日状态（封存/心情）：那一天在本机存在、或这批拉取里刚好带来了它的条目，才落 */
    for (const ds of d.daystates || []) {
      const localId = uidToLocal(ds.uid)
      if (!S.days[ds.day] && !batchDays[ds.day]) continue
      storeApplyDaystate(ds.day, localId, ds)
    }
    /* 关键记录 */
    for (const dk of d.daykeys || []) {
      if (!S.days[dk.day] && !batchDays[dk.day]) continue
      storeApplyKeys(dk.day, dk.keys || [], dk.rev || 1)
    }

    /* 对方改了昵称/颜色也跟过来 */
    if (d.partner && auth.partner && auth.partner.uid === d.partner.uid) {
      if (S.profile.partnerName !== d.partner.nickname || S.profile.partnerColor !== d.partner.color) {
        S.profile.partnerName = d.partner.nickname
        S.profile.partnerColor = d.partner.color
        touch('profile')
      }
    }

    sync.last = d.since || sync.last
    sync.err = ''
    saveState()
    if (fromPartner > 0) {
      sync.notice += fromPartner
      toast('TA 写了 ' + fromPartner + ' 条新记录')
    }
  } catch (e) {
    sync.err = (e && e.msg) || '拉取失败，稍后重试'
  } finally {
    sync.busy = false
  }
}

/* ---- 远端写入 store（这些函数不触发同步钩子，避免回声） ---- */
function storeInsertRemote(e, day) {
  ensureDay(day)
  const arr = S.months[monthOf(day)] || (S.months[monthOf(day)] = [])
  arr.push(e)
  arr.sort(function (a, b) { return a.t - b.t })
  touch('m', monthOf(day))
}
function storeUpdateRemote(cur, e, photos) {
  cur.by = uidToLocal(e.uid)
  cur.k = e.day
  cur.t = e.t
  cur.hm = e.hm
  cur.type = e.type
  cur.text = e.text
  cur.dur = e.dur || 0
  cur.bars = e.bars || []
  cur.late = e.late || 0
  cur.rev = e.rev
  cur.amid = e.amid || ''
  if (e.type === 'photo' || (photos && photos.length)) {
    // 保住已有缓存地址
    cur.photos = photos.map(function (p) {
      const old = (cur.photos || []).find(function (q) { return q.mid === p.mid && q.src })
      return { mid: p.mid, src: (p.src || (old && old.src) || '') }
    })
    if (!cur.photos.length) cur.photos = []
  }
  touch('m', monthOf(cur.k))
}
function storeRemoveRemote(e) {
  const mk = monthOf(e.day)
  const arr = S.months[mk] || []
  const i = arr.findIndex(function (x) { return x.id === e.cid })
  if (i >= 0) { arr.splice(i, 1); touch('m', mk) }
}
function storeApplyDaystate(day, localId, ds) {
  const d = ensureDay(day)
  const p = person(day, localId)
  const curRev = p.rev || 0
  if ((ds.rev || 1) <= curRev) return
  p.sealed = !!ds.sealed
  p.mood = ds.mood || 3
  p.moodSet = !!ds.moodSet
  p.rev = ds.rev || 1
  touch('days')
}
function storeApplyKeys(day, keys, rev) {
  const d = ensureDay(day)
  if ((rev || 1) <= (d.keysRev || 0)) return
  d.keys = keys.slice()
  d.keysRev = rev || 1
  touch('days')
}

/* ---- 配对 / 登录态变化 ---- */
function onPaired() {
  map[S.profile.selfId] = auth.uid
  if (auth.partner) map[S.profile.partnerId] = auth.partner.uid
  saveState()
  bootstrap()
}
function onUnpaired() {
  sync.last = 0
  sync.notice = 0
  map = {}
  dirty = { entries: [], daysets: [], daykeys: [], tombs: [] }
  saveState()
  saveDirty()
  try { uni.removeStorageSync(BOOT) } catch (e) { }
  pause()
}
function onLoggedOut() {
  onUnpaired()
}
/* 首次配对：把本机已有的真实记录整批推上去 */
function bootstrap() {
  try {
    const mark = uni.getStorageSync(BOOT)
    if (mark === auth.pairId) { start(); return }
  } catch (e) { }
  uni.setStorageSync(BOOT, auth.pairId)
  const cids = []
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) { if (!e.demo) { cids.push(e.id); markEntry(e.id) } })
  })
  Object.keys(S.days).forEach(function (day) {
    const d = S.days[day]
    if (d.keys && hasReal(day)) markKeys(day)
  })
  if (hasReal(todayKey()) || S.days[todayKey()]) markDay(todayKey())
  start()
}

/* ---- 轮询 ---- */
let pollIv = 0
async function tick() {
  if (!ready() || sync.busy) return
  try { await flush() } catch (e) { }
  // 不管有没有要推的，每个周期都要拉一次（对方的改动不会自己长腿跑过来）
  if (ready()) await pull().catch(function () { })
}
function start() {
  if (pollIv || !ready()) return
  sync.on = true
  tick()
  pollIv = setInterval(function () { tick() }, 30000)
}
function pause() {
  if (pollIv) clearInterval(pollIv)
  pollIv = 0
  sync.on = false
}
/* ---- 对外 ---- */
export function clearNotice() { sync.notice = 0 }
export function pullNow() { return pull() }

export function initSync() {
  loadState()
  if (auth.paired && !map[S.profile.selfId]) {
    // 老会话恢复：把映射补回来
    map[S.profile.selfId] = auth.uid
    if (auth.partner) map[S.profile.partnerId] = auth.partner.uid
    saveState()
  }
  setSyncHook(onStoreChange)
  if (ready()) bootstrap()
  else if (auth.paired) refreshPair().then(function () { if (auth.paired) onPaired() })
}
export { onPaired, onUnpaired, onLoggedOut, start as syncStart, pause as syncPause }
