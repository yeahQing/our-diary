/* 云端同步引擎。
   数据仍然是先写本机（store.js），写入时通过同步钩子把「哪里脏了」记到待办清单；
   本清单定期推到云端（push），再拉回来对方和自己其它设备的改动（pull）合并进本机。
   规则：
   - 「以 TA 的身份查看」下的写入不入队。
   - 每档数据都带 rev，谁的新听谁的（rev 大者胜），同一台设备重复推送幂等。
   - 照片/语音先传成云端 media id，对方按需下载缓存。
   - 日状态（封存/心情）只推本机账号自己的那一档；对方的档靠 pull 合并。 */
import { reactive } from 'vue'
import { api, cloud, setAuthHandler, getToken } from './cloud.js'
import { auth, refreshPair, expireSession, setProfile, updatePartnerCache } from './auth.js'
import { S, findEntry, ensureDay, person, touch, saved, setSyncHook, toast } from './store.js'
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
let dirty = { entries: [], daysets: [], daykeys: [], todos: [], tombs: [] }
const mediaCache = {}   // mid → dataURI / 本地文件路径（本会话内有效）

function loadState() {
  try {
    const s = uni.getStorageSync(ST) || {}
    map = s.map || {}
    sync.last = s.last || 0
    profileDirty = !!s.profileDirty
  } catch (e) { }
  try {
    const d0 = uni.getStorageSync(DT)
    if (d0 && d0.entries) {
      dirty = d0
      if (!Array.isArray(dirty.todos)) dirty.todos = []
    } else {
      // 存储里没有队列就是空队列：不能沿用内存里上一个账号的待推清单
      dirty = { entries: [], daysets: [], daykeys: [], todos: [], tombs: [] }
    }
  } catch (e) { }
  countPend()
}
function saveState() {
  try { uni.setStorageSync(ST, { map, last: sync.last, profileDirty }) } catch (e) { }
}
function saveDirty() {
  try { uni.setStorageSync(DT, dirty) } catch (e) { }
  countPend()
}
function countPend() {
  sync.pend = dirty.entries.length + dirty.daysets.length + dirty.daykeys.length + dirty.todos.length + dirty.tombs.length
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

function markTodos(day) {
  // 只推本机账号自己的那份清单
  if (!ready()) return
  const k = day + '|' + S.profile.selfId
  if (dirty.todos.indexOf(k) >= 0) return
  dirty.todos.push(k)
  saveDirty()
  scheduleFlush()
}

function hasReal(day) {
  const arr = S.months[monthOf(day)] || []
  return arr.some(function (e) { return e.k === day })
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
  else if (kind === 'todos') { if (p.localId === S.profile.selfId) markTodos(p.day) }
  else if (kind === 'clearAll') {
    // 全部清空：把已上云的条目标删除（对方那边也会消失）。
    // 没登录/没配对/「以 TA 身份查看」时不动云端——这批墓碑要是留在队列里，
    // 之后解绑重配会被带进新空间，把新空间的记录误删掉。
    if (ready()) {
      ;(p.entries || []).forEach(function (t) {
        dirty.tombs.push({ cid: t.cid, day: t.day, rev: t.rev })
      })
      saveDirty()
      scheduleFlush()
    }
  }
}

/* ---- 媒体 ---- */
function fileToB64(src) {
  return new Promise((resolve, reject) => {
    // 读文件挂死（坏文件/缓存被清）不能把整个同步队列卡住，15 秒读不出来就放弃
    const to = setTimeout(function () { reject({ code: 'MEDIA', msg: '有一个附件读取超时，稍后重试' }) }, 15000)
    const ok = function (v) { clearTimeout(to); resolve(v) }
    const no = function (e) { clearTimeout(to); reject(e || { code: 'MEDIA', msg: '有一个附件读取失败' }) }
    // #ifdef MP-WEIXIN
    uni.getFileSystemManager().readFile({
      filePath: src,
      encoding: 'base64',
      success: function (r) { ok(r.data) },
      fail: function () { ok('') }
    })
    return
    // #endif
    // #ifdef H5
    if (/^data:/.test(src)) { ok(String(src).split(',')[1] || ''); return }
    fetch(src).then(function (r) { return r.blob() }).then(function (b) {
      const fr = new FileReader()
      fr.onload = function () { ok(String(fr.result).split(',')[1] || '') }
      fr.onerror = no
      fr.readAsDataURL(b)
    }).catch(no)
    // #endif
    // #ifdef APP-PLUS
    plus.io.resolveLocalFileSystemURL(src, function (entry) {
      entry.file(function (file) {
        const reader = new plus.io.FileReader()
        reader.onloadend = function (e) { ok(String(e.target.result).split(',')[1] || '') }
        reader.onerror = no
        reader.readAsDataURL(file)
      }, no)
    }, no)
    // #endif
  })
}
function guessMime(src) {
  if (/^data:audio/.test(src)) return 'audio/mp3'
  if (/\.mp3$/i.test(src)) return 'audio/mp3'
  return 'image/jpeg'
}
/* 云端 media 表单条上限是 700000（服务端一致），先在本机量一下，
   免得白传一次再被拒，还让这条改动卡在队列里反复重试 */
const MEDIA_MAX = 700000
async function uploadMedia(src, kind) {
  const data = await fileToB64(src)
  if (!data) throw { code: 'MEDIA', msg: '有一个附件读不出来，还没同步上去' }
  if (data.length > MEDIA_MAX) throw { code: 'MEDIA', msg: '有一个附件太大了，云端装不下' }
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
  const touchedM = {}
  Object.keys(S.months).forEach(function (mk) {
    let ch = false
    S.months[mk].forEach(function (e) {
      (e.photos || []).forEach(function (p) { if (p.mid === mid && !p.src) { p.src = mediaCache[mid]; ch = true } })
      if (e.amid === mid && !e.audio) { e.audio = mediaCache[mid]; ch = true }
    })
    if (ch) touchedM[mk] = true
  })
  // 条目在月分片里，要落盘的也是月分片（之前写成 days，缓存一直没真正存下来，每次冷启动都要重新下载）
  Object.keys(touchedM).forEach(function (mk) { touch('m', mk) })
}

/* ---- 推送 ---- */
let flushTimer = 0
let warnedReject = false
let pushBusy = false
let pullBusy = false
let pullStartedAt = 0
let curTask = null
let curSettle = null
let abortPull = false
function scheduleFlush() {
  clearTimeout(flushTimer)
  flushTimer = setTimeout(function () { flush().catch(function () { }) }, 800)
}
/* 用户刚发的内容不等防抖：立刻推（照片/语音会先传媒体再推） */
export function flushNow() {
  clearTimeout(flushTimer)
  flushTimer = 0
  flush().catch(function () { })
}
async function uploadEntryMedias(e) {
  for (const p of (e.photos || [])) {
    if (!p.mid && p.src && !p.g) p.mid = await uploadMedia(p.src, 'photo')
  }
  if (e.audio && !e.amid) e.amid = await uploadMedia(e.audio, 'audio')
}
function buildItems() {
  const items = []
  const kept = { entries: [], daysets: [], daykeys: [], todos: [], tombs: [] }
  const drop = { entries: [], daysets: [], daykeys: [], todos: [] }
  for (const cid of dirty.entries) {
    const e = findEntry(cid)
    // 条目已经不在（清空/清演示）或演示数据：出队别空转，否则「N 条待同步」永远挂着
    if (!e) { drop.entries.push(cid); continue }
    items.push({
      kind: 'entry', cid: cid, rev: e.rev || 1,
      data: { day: e.k, t: e.t, hm: e.hm, type: e.type, text: e.text || '', medias: (e.photos || []).map(function (p) { return p.mid }).filter(Boolean), amid: e.amid || '', dur: e.dur || 0, bars: e.bars || [], late: e.late || 0, rev: e.rev || 1, deleted: false }
    })
    kept.entries.push(cid)
  }
  for (const k of dirty.daysets) {
    const parts = k.split('|'), day = parts[0], localId = parts[1]
    const d = S.days[day], p = d && d.p[localId]
    if (!p) { drop.daysets.push(k); continue }
    items.push({ kind: 'daystate', day: day, rev: p.rev || 1, data: { day: day, sealed: !!p.sealed, mood: p.mood || 3, moodSet: !!p.moodSet, rev: p.rev || 1 } })
    kept.daysets.push(k)
  }
  for (const day of dirty.daykeys) {
    const d = S.days[day]
    if (!d || !d.keys) { drop.daykeys.push(day); continue }
    items.push({ kind: 'daykeys', day: day, rev: d.keysRev || 1, data: { day: day, keys: d.keys, rev: d.keysRev || 1 } })
    kept.daykeys.push(day)
  }
  for (const k of dirty.todos) {
    const parts = k.split('|'), day = parts[0], localId = parts[1]
    const d = S.days[day], td = d && d.todos && d.todos[localId]
    if (!td || !Array.isArray(td.items)) { drop.todos.push(k); continue }
    items.push({ kind: 'todos', day: day, rev: td.rev || 1, data: { day: day, items: td.items, rev: td.rev || 1 } })
    kept.todos.push(k)
  }
  for (const t of dirty.tombs) {
    items.push({ kind: 'entry', cid: t.cid, rev: (t.rev || 1) + 1, data: { day: t.day, deleted: true, rev: (t.rev || 1) + 1 } })
    kept.tombs.push(t)
  }
  // 清掉已失效的队列项
  if (drop.entries.length) dirty.entries = dirty.entries.filter(function (c) { return drop.entries.indexOf(c) < 0 })
  if (drop.daysets.length) dirty.daysets = dirty.daysets.filter(function (k) { return drop.daysets.indexOf(k) < 0 })
  if (drop.daykeys.length) dirty.daykeys = dirty.daykeys.filter(function (d) { return drop.daykeys.indexOf(d) < 0 })
  if (drop.todos.length) dirty.todos = dirty.todos.filter(function (k) { return drop.todos.indexOf(k) < 0 })
  if (drop.entries.length || drop.daysets.length || drop.daykeys.length || drop.todos.length) saveDirty()
  return { items: items, kept: kept }
}
async function flush() {
  if (!ready() || pushBusy || sync.pend === 0) {
    // 没东西可推：如果是拉取合并留下的「保存中」，也要恢复成已保存
    if (sync.pend === 0 && S.save.s === 'saving') saved()
    return
  }
  pushBusy = true
  sync.busy = true
  let rejectedBatch = false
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
      const tk = getToken()
      const r = await api('sync', { action: 'push', items: chunk })
      // 推送在路上时换过账号/会话：结果属于上一个账号，不拿它来改现在的待推清单
      if (getToken() !== tk) return
      // 服务端拒收（多半是云函数版本太旧不认识新数据类型）绝不能静默：
      // 这一批一条都不出队，留在清单里等云端升级后重推；只喊一声让用户升级
      const rejected = (r.data && r.data.rejected) || 0
      if (rejected > 0 && !warnedReject) {
        warnedReject = true
        toast('有 ' + rejected + ' 条改动没被云端接受，请把云函数更新到最新版后重试')
      }
      if (rejected > 0) { rejectedBatch = true; break }
      // 发出去、且发送期间内容没再变过的才算送达；没进这批的、推送路上又改过的（rev 变了）都留在清单里，下一轮重推。
      // 不然「编辑成功」的内容可能永远推不上去。
      const sentE = {}, sentD = {}, sentK = {}, sentT = {}
      chunk.forEach(function (i) {
        if (i.kind === 'entry') sentE[i.cid] = i.rev
        else if (i.kind === 'daystate') sentD[i.day] = i.rev
        else if (i.kind === 'daykeys') sentK[i.day] = i.rev
        else if (i.kind === 'todos') sentT[i.day] = i.rev
      })
      dirty.entries = dirty.entries.filter(function (c) {
        const want = sentE[c]
        if (want === undefined) return true
        const e = findEntry(c)
        return !e || (e.rev || 1) !== want
      })
      dirty.daykeys = dirty.daykeys.filter(function (day) {
        const want = sentK[day]
        if (want === undefined) return true
        const d = S.days[day]
        return !d || (d.keysRev || 0) !== want
      })
      dirty.daysets = dirty.daysets.filter(function (k) {
        const parts = k.split('|'), day = parts[0], lid = parts[1]
        const want = sentD[day]
        if (want === undefined) return true
        const p = S.days[day] && S.days[day].p[lid]
        return !p || (p.rev || 1) !== want
      })
      dirty.todos = dirty.todos.filter(function (k) {
        const parts = k.split('|'), day = parts[0], lid = parts[1]
        const want = sentT[day]
        if (want === undefined) return true
        const td = S.days[day] && S.days[day].todos && S.days[day].todos[lid]
        return !td || (td.rev || 0) !== want
      })
      const sentTombs = chunk.filter(function (i) { return i.data && i.data.deleted }).map(function (i) { return i.cid })
      dirty.tombs = dirty.tombs.filter(function (t) { return sentTombs.indexOf(t.cid) < 0 })
      saveDirty()
      if (b2.items.length <= 100) break
    }
    sync.err = ''
  } catch (e) {
    sync.err = (e && e.msg) || '同步失败，稍后重试'
  } finally {
    pushBusy = false
    sync.busy = pullBusy
    countPend()
  }
  // 推送成功但路上又改过的（rev 变了留在清单里）：2 秒后补推一轮；失败的话等下一个轮询周期，别连着打。
  // 被拒收的那批不马上重试（重试也没用，等云端升级后由下一个轮询周期接手）
  if (ready() && sync.pend > 0 && !sync.err && !rejectedBatch) scheduleFlush()
  if (ready() && sync.pend === 0) pull().catch(function () { })
}

/* ---- 拉取与合并 ---- */
function uidToLocal(uid) {
  if (map[S.profile.selfId] === uid || uid === auth.uid) return S.profile.selfId
  if (map[S.profile.partnerId] === uid) return S.profile.partnerId
  return S.profile.partnerId
}
async function pull(forceSince, hold) {
  if (!ready() || pullBusy) return null
  pullBusy = true
  sync.busy = true
  let held = false          // 本轮里已经用过挂起请求（hasMore 续拉不再挂）
  try {
    const firstPull = sync.last === 0
    // 全量拉取（since=0）时顺便记下云端都有什么，拉完返回给冷启动对账用
    const seen = forceSince === 0 ? { e: {}, t: {}, d: {}, k: {} } : null
    let fromPartner = 0
    /* 分批拉：服务端每类最多 500 条，没拉完（hasMore）就把游标推到本批最后一条，接着拉下一批。
       以前一批截断后游标照样往前走，多出来的改动就永久丢了。 */
    while (true) {
      const tk = getToken()
      // 长轮询：只挂每轮第一发（hasMore 续拉、冷启动全量不挂，要立刻拿数据）
      const useHold = !!hold && !held
      held = held || useHold
      curTask = null
      curSettle = null
      pullStartedAt = Date.now()
      const r = await api('sync', { action: 'pull', since: forceSince !== undefined ? forceSince : sync.last, hold: useHold ? 1 : 0 }, useHold ? 28000 : undefined, function (t, settle) { curTask = t; curSettle = settle })
      // 拉取在路上时换过账号/会话：这份结果是上一个账号的，丢掉，绝不能写进现在的数据里
      if (getToken() !== tk) return null
      const d = r.data
      const partnerUid = (auth.partner && auth.partner.uid) || map[S.profile.partnerId]

      /* 条目 */
      for (const e of d.entries || []) {
        if (seen) seen.e[e.cid] = true
        if (e.deleted) { storeRemoveRemote(e); continue }
        const localId = uidToLocal(e.uid)
        const photos = (e.medias || []).map(function (mid) { return { mid: mid, src: mediaCache[mid] || '' } })
        const cur = findEntry(e.cid)
        if (!cur) {
          storeInsertRemote({
            id: e.cid, by: localId, k: e.day, t: e.t, hm: e.hm, type: e.type, text: e.text,
            photos: photos, amid: e.amid || '', dur: e.dur || 0, bars: e.bars || [], late: e.late || 0, rev: e.rev
          }, e.day)
          if (e.uid === partnerUid && !firstPull) fromPartner++
          for (const p of photos) if (!p.src) ensureMedia(p.mid, 'photo').catch(function () { })
          if (e.amid) ensureMedia(e.amid, 'audio').catch(function () { })
        } else if ((e.rev || 0) > (cur.rev || 0)) {
          storeUpdateRemote(cur, e, photos)
          for (const p of photos) if (!p.src && p.mid) ensureMedia(p.mid, 'photo').catch(function () { })
          if (e.amid && !cur.audio) ensureMedia(e.amid, 'audio').catch(function () { })
        }
      }

      /* 日状态（封存/心情）与关键记录：直接落库，ensureDay 会按需把那一天建出来。
         以前「本机没这天就跳过」会漏：跳过了游标还往前走，这份封存/心情就永远丢了。 */
      for (const ds of d.daystates || []) { if (seen) seen.d[ds.day + '|' + ds.uid] = true; storeApplyDaystate(ds.day, uidToLocal(ds.uid), ds) }
      for (const dk of d.daykeys || []) { if (seen) seen.k[dk.day] = true; storeApplyKeys(dk.day, dk.keys || [], dk.rev || 1) }
      for (const dt of d.todos || []) { if (seen) seen.t[dt.day + '|' + dt.uid] = true; storeApplyTodos(dt.day, uidToLocal(dt.uid), dt.items || [], dt.rev || 1) }

      /* 对方改了昵称/颜色/头像也跟过来 */
      if (d.partner && auth.partner && auth.partner.uid === d.partner.uid) {
        if (S.profile.partnerName !== d.partner.nickname || S.profile.partnerColor !== d.partner.color || (S.profile.partnerAvatar || '') !== (d.partner.avatar || '')) {
          S.profile.partnerName = d.partner.nickname
          S.profile.partnerColor = d.partner.color
          S.profile.partnerAvatar = d.partner.avatar || ''
          touch('profile')
          updatePartnerCache(d.partner.nickname, d.partner.color)
        }
      }

      /* 关系标签：一方提议、另一方同意才生效（服务端 pair 上的 relation/pending）。
         提议到来、被同意、被拒绝三种变化都用轻提示说一声 */
      if (d.relation !== undefined) {
        const hadPending = S.profile.relationPending || ''
        const hadRel = S.profile.relation
        const pendingNow = d.relationPending || ''
        const byMe = !!pendingNow && d.relationBy === auth.uid
        const relChanged = hadRel !== d.relation
        if (relChanged) S.profile.relation = d.relation
        S.profile.relationPending = pendingNow
        S.profile.relationBy = d.relationBy || ''
        if (relChanged || pendingNow !== hadPending) touch('profile')
        // 我自己撤回的提议：静默清掉本地标记，不当成「被拒绝」
        const wasMyCancel = !pendingNow && !!hadPending && S.profile.relationAck === hadPending
        if (S.profile.relationAck) S.profile.relationAck = ''
        if (relChanged) {
          touch('profile')
          toast('你们的关系现在是「' + d.relation + '」')
        } else if (pendingNow && !byMe && pendingNow !== hadPending) {
          // 红点由「我们」页签的 usDot 常亮承担（pending 没处理完就一直亮），这里只提示一声
          toast('TA 提议把关系改为「' + pendingNow + '」，去「我们」页确认')
        } else if (!pendingNow && hadPending && !wasMyCancel) {
          toast('TA 没有同意这次关系修改')
        }
      }

      if (d.hasMore) {
        let mu = 0
        ;(d.entries || []).concat(d.daystates || []).concat(d.daykeys || []).concat(d.todos || []).forEach(function (x) { if ((x.u || 0) > mu) mu = x.u })
        if (!mu) break   // 服务端没带回时间戳（老版本函数），别死循环
        sync.last = mu - 1
        continue
      }

      /* 游标往回让 5 秒：查询执行期间落库的改动，写入时间会小于服务器的时间快照，
         留一段重叠下次才能补拉到（合并按 rev 幂等，重复拉到也无所谓） */
      sync.last = Math.max(sync.last, (d.since || 0) - 5000)
      sync.err = ''
      saveState()
      if (fromPartner > 0) {
        sync.notice += fromPartner
        toast('TA 写了 ' + fromPartner + ' 条新记录')
      }
      break
    }
    return seen
  } catch (e) {
    if (abortPull || (e && e.code === 'ABORT')) { abortPull = false }   // 手动刷新掐断的挂起请求：不算错误，新查询马上会跑
    else sync.err = (e && e.msg) || '拉取失败，稍后重试'
  } finally {
    pullBusy = false
    sync.busy = pushBusy
  }
  return seen
}

/* ---- 冷启动对账 ----
   全量拉取（pull(0)）后，把「本地有、云端没有」的改动重新入队。
   正常流程队列不会丢件；这层兜底专治历史意外（服务端拒收后出队、
   入队时序缝隙等），保证本机内容最终一定上云。 */
function reconcile(seen) {
  if (!seen || !ready()) return
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) { if (!seen.e[e.id]) markEntry(e.id) })
  })
  const myUid = map[S.profile.selfId]
  Object.keys(S.days).forEach(function (day) {
    const d = S.days[day]
    if (d.todos && d.todos[S.profile.selfId] && !seen.t[day + '|' + myUid]) markTodos(day)
    if (d.p && d.p[S.profile.selfId] && !seen.d[day + '|' + myUid]) markDay(day)
    if (d.keys && d.keysRev && !seen.k[day]) markKeys(day)
  })
  // 「开始记录的日期」以这对账号最早的一条记录为准：换设备重登、清存储重装后
  // finishSetup 会把 since 重置成当天，两边就显示得不一样了——这里统一回最早记录日。
  // 只往早了改，不动更晚的（比如清空记录后不倒退）。
  let min = ''
  Object.keys(S.months).forEach(function (mk) {
    S.months[mk].forEach(function (e) { if (e.k && (!min || e.k < min)) min = e.k })
  })
  if (min && S.profile.since && min < S.profile.since) {
    S.profile.since = min
    touch('profile')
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
function storeApplyTodos(day, localId, items, rev) {
  const d = ensureDay(day)
  if (!d.todos) d.todos = {}
  const cur = d.todos[localId]
  if (cur && (rev || 1) <= (cur.rev || 0)) return
  d.todos[localId] = { items: (items || []).slice(), rev: rev || 1 }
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
  dirty = { entries: [], daysets: [], daykeys: [], todos: [], tombs: [] }
  saveState()
  saveDirty()
  try { uni.removeStorageSync(BOOT) } catch (e) { }
  pause()
}
function onLoggedOut() {
  // 退出登录 / 登录过期：只停同步。本机数据原样留着——它属于刚才那个账号（profile.uid
  // 记着归属），换账号登录时由 store.switchAccount 归档或换回。
  // 不走 onUnpaired：那是解绑用的，会清掉还没推上去的改动队列
  sync.notice = 0
  sync.err = ''
  pause()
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
    S.months[mk].forEach(function (e) { cids.push(e.id); markEntry(e.id) })
  })
  Object.keys(S.days).forEach(function (day) {
    const d = S.days[day]
    if (d.keys && hasReal(day)) markKeys(day)
  })
  if (hasReal(todayKey()) || S.days[todayKey()]) markDay(todayKey())
  start()
}

/* ---- 实时同步循环 ----
   前台用「长轮询」：拉取带上 hold=1，云端没有新东西就先不回，挂到最多 10 秒——
   一有新消息/待办/关系变化立刻返回，返回后马上发起下一轮，相当于一条常驻通道。
   新消息从 TA 手机到你这台，通常 2 秒上下（TA 端发送 + 云端 1.2 秒轮询 + 网络）。
   旧版 sync 云函数不认识 hold，会立刻回空：连续两次就自动退回 8 秒定时轮询。
   退后台改回 30 秒一轮的普通轮询，省流量省云额度。 */
let pollMs = 30000     // 普通轮询节奏：前台 8 秒（旧服务端/有待推时），后台 30 秒
let active = true      // 页面在前台
let holdOK = true      // 服务端支持长轮询
let holdStrikes = 0
let loopOn = false
let wakeFn = null
function loopSleep(ms) {
  return new Promise(function (r) {
    let done = false
    wakeFn = function () { if (done) return; done = true; r() }
    setTimeout(function () { if (done) return; done = true; wakeFn = null; r() }, ms)
  })
}
function wakeLoop() { if (wakeFn) wakeFn() }
async function loop() {
  if (loopOn) return
  loopOn = true
  while (sync.on) {
    try {
      // 看门狗：万一拉取的 promise 因平台怪癖永远不落定，35 秒后强制解卡
      if (pullBusy && pullStartedAt && Date.now() - pullStartedAt > 35000) {
        pullBusy = false
        abortPull = false
        pullStartedAt = 0
      }
      if (!ready()) {
        await loopSleep(800); continue
      }
      try { await flush() } catch (e) { }
      if (!sync.on) break
      if (!ready()) continue
      if (active && holdOK && sync.pend === 0) {
        const t0 = Date.now()
        await pull(undefined, true)
        if (!sync.on) break
        // 1 秒内就回来说明服务端没挂住（旧版不认识 hold）：连续两次退回定时轮询
        if (Date.now() - t0 < 900) { holdStrikes++; if (holdStrikes >= 2) holdOK = false }
        else holdStrikes = 0
        continue
      }
      // 普通轮询节奏（旧服务端/后台/有待推）：睡 pollMs 后推+拉一次
      await loopSleep(pollMs)
      if (!sync.on) break
      if (!ready()) continue
      try { await flush() } catch (e) { }
      if (ready()) await pull().catch(function () { })
    } catch (e) {
      // 循环兜底：任何意外都不让实时循环死掉，2 秒后继续
      await loopSleep(2000)
    }
  }
  loopOn = false
}
function start() {
  if (sync.on || !ready()) return
  sync.on = true
  // 每次冷启动强制全量拉一次（since=0）：兜住游标类异常导致的漏拉。
  // 合并按 rev 幂等，重复拉到不会重复入库；数据多时靠 hasMore 分批。
  // 拉完顺手对账：本地有、云端没有的重新入队补推（reconcile）。
  pull(0).then(reconcile).catch(function () { })
  loop()
}

/* ---- 我的资料（昵称/专属色/头像）和云端对齐 ----
   同一个账号可能在两台设备上用过，哪边的资料为准：
   - 本机有「改了还没推上去」的资料（profileDirty）→ 推本机的；
   - 没有 → 以云端为准，不能拿这台的旧资料把另一台设备上新改的盖回去。
     （以前是每次启动都推本机的，谁后启动谁覆盖云端。） */
let profileDirty = false   // 本机改过资料、还没成功推上云端
let profileSeq = 0         // 每改一次资料加一：早先发出的那次推送成功时，不能把之后的新改动也标成「已推」
let profilePushed = false  // 这次会话已经对齐过了
function pushLocalProfile() {
  const seq = profileSeq
  return setProfile(S.profile.name, S.profile.color, S.profile.avatar).then(function (p) {
    if (seq === profileSeq) { profileDirty = false; saveState() }
    return p
  })
}
/* 改了资料就调它：记为待推，马上推；失败 5 秒后补推一次，还没成功就留到下次启动再对齐 */
export function pushProfileNow() {
  if (!auth.on) return
  profileDirty = true
  profileSeq++
  saveState()
  const retry = function () { pushLocalProfile().catch(function () { }) }
  pushLocalProfile().catch(function () { setTimeout(retry, 5000) })
}
/* 每次会话开始时对齐一次（start 里调） */
function alignOwnProfile() {
  if (profilePushed || !auth.on || !S.profile.setup) return
  profilePushed = true
  if (profileDirty) { pushLocalProfile().catch(function () { }); return }
  const n = auth.nickname, c = auth.color | 0, av = auth.avatar || ''
  if (!n) return
  if (S.profile.name !== n || S.profile.color !== c || (S.profile.avatar || '') !== av) {
    S.profile.name = n
    S.profile.color = c
    S.profile.avatar = av
    touch('profile')
  }
}
/* 前台/后台切换：前台长轮询（≈实时），后台 30 秒一轮。切换时把循环从睡眠里叫醒 */
export function syncSetActive(a) {
  active = a !== false
  pollMs = active ? 8000 : 30000
  wakeLoop()
}
function pause() {
  sync.on = false
  wakeLoop()
}
/* ---- 对外 ---- */
export function clearNotice() { sync.notice = 0 }
/* 手动刷新：如果长轮询正占着通道，掐断它（并手动落定，部分平台 abort 不触发回调），
   让一次全新的查询立刻跑 */
export function pullNow() {
  if (pullBusy && curTask) {
    abortPull = true
    try { curTask.abort() } catch (e) { }
    if (curSettle) { const s = curSettle; curSettle = null; s({ code: 'ABORT', msg: '手动刷新' }) }
    return Promise.resolve(null)
  }
  return pull()
}

export function initSync() {
  loadState()
  profilePushed = false      // 新会话/新账号：资料要重新和云端对齐一次
  if (auth.paired && !map[S.profile.selfId]) {
    // 老会话恢复：把映射补回来
    map[S.profile.selfId] = auth.uid
    if (auth.partner) map[S.profile.partnerId] = auth.partner.uid
    saveState()
  }
  setSyncHook(onStoreChange)
  // 资料对齐放在这里而不是 start() 里：没配对的账号不启动同步轮询，但资料同样要和云端对齐
  alignOwnProfile()
  if (ready()) bootstrap()
  else if (auth.paired) refreshPair().then(function () { if (auth.paired) onPaired() })
}

/* token 失效（30 天没活跃 / 服务端作废）：任何一个云调用收到 AUTH 都会走到这里。
   先清会话（expireSession 同步生效），如果刚才确实是登录态，再停轮询、清空同步队列
   （这些待推改动属于旧会话，留着只会错推给下一个配对），最后提示重新登录。 */
setAuthHandler(function () {
  const was = auth.on
  expireSession()
  if (was) {
    onLoggedOut()
    toast('登录已过期，请重新登录')
  }
})
export { onPaired, onUnpaired, onLoggedOut, start as syncStart, pause as syncPause }
