'use strict'
/* 数据同步：push（客户端把本地改动推上来）/ pull（拉取对方和自己的最新改动）
   合并规则：带 rev，服务端只接受 rev 更大的那版；同一 (pairId, cid) 幂等。
   所有查询都限定在「我所在 pair」范围内，别的账号碰不到这些数据。 */

const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const pairs = db.collection('pairs')
const entries = db.collection('entries')
const daystates = db.collection('daystates')
const daykeys = db.collection('daykeys')
const todos = db.collection('todos')

const TOKEN_MS = 30 * 24 * 3600 * 1000
const PULL_LIMIT = 500
const PUSH_MAX = 200
/* 长轮询：hold=1 的拉取没有新数据时不急着回空，隔一小会儿查一遍，挂到 HOLD_MS 为止。
   一有数据立刻回。挂 10 秒远小于客户端 28 秒超时；
   云函数自身的超时时间已在 package.json 里配成 30 秒，别低于 HOLD_MS+两次查询耗时。 */
const HOLD_MS = 10000
const HOLD_STEP = 1200
const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms) }) }

function ok(data) { return { ok: true, serverTime: Date.now(), data: data === undefined ? null : data } }
function fail(msg, code) { return { ok: false, code: code || 'ERR', msg: msg || '', serverTime: Date.now() } }
function readBody(event) {
  let b = event.body
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}') } catch (e) { b = {} } }
  return b || {}
}
async function authUid(token) {
  if (!token) return null
  const r = await db.collection('tokens').where({ token: String(token) }).get()
  const t = r.data && r.data[0]
  if (!t) return null
  if (Date.now() - t.at > TOKEN_MS) return null
  await db.collection('tokens').doc(t._id).update({ at: Date.now() })   // 等 写完再返回，30 天滑动续期才真的生效
  return t.uid
}
async function requirePair(uid) {
  const r = await pairs.where({ members: uid }).get()
  const pair = r.data && r.data[0]
  if (!pair) return null
  const otherUid = pair.members.find(function (x) { return x !== uid })
  const otherR = await users.doc(otherUid).get()
  return { pair, otherUid, partner: (otherR.data && otherR.data[0]) || null }
}

/* 把条目/日状态/关键记录压成只传必要字段 */
function entryOut(e) {
  return { cid: e.cid, uid: e.uid, day: e.day, t: e.t, hm: e.hm, type: e.type, text: e.text || '', medias: e.medias || [], amid: e.amid || '', dur: e.dur || 0, bars: e.bars || [], late: e.late || 0, rev: e.rev, deleted: !!e.deleted }
}

exports.main = async function (event) {
  const body = readBody(event)
  const action = body.action
  try {
    const uid = await authUid(body.token)
    if (!uid) return fail('登录已过期，请重新登录', 'AUTH')
    const ctx = await requirePair(uid)
    if (!ctx) return fail('还没有配对，先去「我们」页配对', 'NO_PAIR')
    const pairId = ctx.pair._id

    /* ---- 拉取：since 之后所有改动（按写入时间升序 + hasMore 分页，一批最多 500 条，
       多于一批时客户端拿本批最后一条的时间接着拉，保证长时间离线后也能全部拉齐） ---- */
    if (action === 'pull') {
      const since = Number(body.since) || 0
      const hold = !!body.hold
      const deadline = Date.now() + HOLD_MS
      /* 一趟查询：四类改动各取 since 之后的一批（升序 + hasMore，多了客户端接续拉）。
         查询完再取时间，配客户端的 5 秒重叠窗把查询期间落库的改动也兜住 */
      const pullOnce = async function () {
        const q = db.command.gt(since)
        const es = await entries.where({ pairId, updatedAt: q }).orderBy('updatedAt', 'asc').limit(PULL_LIMIT).get()
        const ds = await daystates.where({ pairId, updatedAt: q }).orderBy('updatedAt', 'asc').limit(PULL_LIMIT).get()
        const ks = await daykeys.where({ pairId, updatedAt: q }).orderBy('updatedAt', 'asc').limit(PULL_LIMIT).get()
        const ts = await todos.where({ pairId, updatedAt: q }).orderBy('updatedAt', 'asc').limit(PULL_LIMIT).get()
        const now = Date.now()
        return {
          since: now,
          hasMore: es.data.length >= PULL_LIMIT || ds.data.length >= PULL_LIMIT || ks.data.length >= PULL_LIMIT || ts.data.length >= PULL_LIMIT,
          entries: es.data.map(function (e) { const o = entryOut(e); o.u = e.updatedAt || 0; return o }),
          daystates: ds.data.map(function (d) { return { day: d.day, uid: d.uid, sealed: !!d.sealed, mood: d.mood, moodSet: !!d.moodSet, rev: d.rev, u: d.updatedAt || 0 } }),
          daykeys: ks.data.map(function (d) { return { day: d.day, keys: d.keys || [], rev: d.rev, u: d.updatedAt || 0 } }),
          todos: ts.data.map(function (d) { return { day: d.day, uid: d.uid, items: d.items || [], rev: d.rev, u: d.updatedAt || 0 } }),
          partner: ctx.partner ? { uid: ctx.partner._id, nickname: ctx.partner.nickname, color: ctx.partner.color, avatar: ctx.partner.avatar || '' } : null,
          relation: ctx.pair.relation || '',
          relationPending: ctx.pair.relationPending || '',
          relationBy: ctx.pair.relationBy || ''
        }
      }
      /* 挂起期间什么算「值得立刻返回」：四类数据来了一条就算；
         关系/待确认/对方昵称头像变了也算（这些不在 entries 里，得专门盯） */
      const sig = function (o) {
        return (o.entries.length + o.daystates.length + o.daykeys.length + o.todos.length) + '|' + o.relation + '|' + o.relationPending + '|' + o.relationBy + '|' + (o.partner ? o.partner.nickname + o.partner.color + o.partner.avatar : '')
      }
      let out = await pullOnce()
      if (hold) {
        const first = sig(out)
        while (sig(out) === first && Date.now() < deadline) {
          await sleep(HOLD_STEP)
          // pair（关系三元组）和对方资料可能刚被改，取最新的再查
          const pr = await pairs.doc(ctx.pair._id).get()
          ctx.pair = (pr.data && pr.data[0]) || ctx.pair
          const ur = await users.doc(ctx.otherUid).get()
          ctx.partner = (ur.data && ur.data[0]) || ctx.partner
          out = await pullOnce()
        }
      }
      return ok(out)
    }

    /* ---- 推送：本地改动批量上来（逐项容错：一项坏了不影响整批） ---- */
    if (action === 'push') {
      const items = Array.isArray(body.items) ? body.items.slice(0, PUSH_MAX) : []
      const now = Date.now()
      let applied = 0
      let rejected = 0
      for (const it of items) {
        try {
          const rev = Number(it.rev) || 1
          const d = it.data || {}
          if (it.kind === 'entry') {
            const cid = String(it.cid || '')
            if (!cid || cid.length > 64) { rejected++; continue }
            const cur = await entries.where({ pairId, cid }).get()
            const old = cur.data && cur.data[0]
            if (old && old.rev >= rev) continue
            // 只允许作者本人改自己的条目（清空产生的墓碑除外，那本来就是两个人共同的操作）
            if (old && old.uid !== uid && !d.deleted) { rejected++; continue }
            const doc = { pairId, cid, uid, day: String(d.day || '').slice(0, 20), t: Number(d.t) || now, hm: String(d.hm || '').slice(0, 8), type: String(d.type || 'text').slice(0, 16), text: String(d.text || '').slice(0, 2000), medias: Array.isArray(d.medias) ? d.medias.slice(0, 9).map(function (m) { return String(m).slice(0, 64) }) : [], amid: String(d.amid || '').slice(0, 64), dur: Number(d.dur) || 0, bars: Array.isArray(d.bars) ? d.bars.slice(0, 80).map(Number).map(function (n) { return isFinite(n) ? Math.max(0, Math.min(64, n)) : 0 }) : [], late: Number(d.late) || 0, rev, deleted: !!d.deleted, updatedAt: now }
            if (old) await entries.doc(old._id).update(doc)
            else await entries.add(Object.assign({ createdAt: now }, doc))
            applied++
          } else if (it.kind === 'daystate') {
            const day = String(it.day || '').slice(0, 20)
            if (!day) { rejected++; continue }
            const cur = await daystates.where({ pairId, day, uid }).get()
            const old = cur.data && cur.data[0]
            if (old && old.rev >= rev) continue
            const doc = { pairId, day, uid, sealed: !!d.sealed, mood: Number(d.mood) || 3, moodSet: !!d.moodSet, rev, updatedAt: now }
            if (old) await daystates.doc(old._id).update(doc)
            else await daystates.add(Object.assign({ createdAt: now }, doc))
            applied++
          } else if (it.kind === 'daykeys') {
            const day = String(it.day || '').slice(0, 20)
            if (!day) { rejected++; continue }
            const cur = await daykeys.where({ pairId, day }).get()
            const old = cur.data && cur.data[0]
            if (old && old.rev >= rev) continue
            const doc = { pairId, day, keys: Array.isArray(d.keys) ? d.keys.slice(0, 12).map(function (s) { return String(s).slice(0, 120) }) : [], rev, updatedAt: now }
            if (old) await daykeys.doc(old._id).update(doc)
            else await daykeys.add(Object.assign({ createdAt: now }, doc))
            applied++
          } else if (it.kind === 'todos') {
            // 每日待办：一天一人一份清单；items 里只留 id/text/done，谁推的就是谁的
            const day = String(it.day || '').slice(0, 20)
            if (!day) { rejected++; continue }
            const cur = await todos.where({ pairId, day, uid }).get()
            const old = cur.data && cur.data[0]
            if (old && old.rev >= rev) continue
            const items = Array.isArray(d.items) ? d.items.slice(0, 20).map(function (x, i) {
              return { id: String((x && x.id) || i).slice(0, 32), text: String((x && x.text) || '').slice(0, 100), done: !!(x && x.done) }
            }).filter(function (x) { return x.text }) : []
            const doc = { pairId, day, uid, items: items, rev, updatedAt: now }
            if (old) await todos.doc(old._id).update(doc)
            else await todos.add(Object.assign({ createdAt: now }, doc))
            applied++
          } else {
            rejected++
          }
        } catch (ie) {
          rejected++   // 单项失败（如并发插入撞唯一索引）继续处理下一项
        }
      }
      return ok({ applied, rejected, since: now })
    }

    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了，稍后再试', 'EXC')
  }
}
