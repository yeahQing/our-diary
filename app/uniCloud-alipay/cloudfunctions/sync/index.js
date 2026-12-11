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

const TOKEN_MS = 30 * 24 * 3600 * 1000
const PULL_LIMIT = 500
const PUSH_MAX = 200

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
  db.collection('tokens').doc(t._id).update({ at: Date.now() })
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

    /* ---- 拉取：since 之后所有改动 ---- */
    if (action === 'pull') {
      const now = Date.now()
      const since = Number(body.since) || 0
      const es = await entries.where({ pairId, updatedAt: db.command.gt(since) }).limit(PULL_LIMIT).get()
      const ds = await daystates.where({ pairId, updatedAt: db.command.gt(since) }).limit(PULL_LIMIT).get()
      const ks = await daykeys.where({ pairId, updatedAt: db.command.gt(since) }).limit(PULL_LIMIT).get()
      return ok({
        since: now,
        entries: es.data.map(entryOut),
        daystates: ds.data.map(function (d) { return { day: d.day, uid: d.uid, sealed: !!d.sealed, mood: d.mood, moodSet: !!d.moodSet, rev: d.rev } }),
        daykeys: ks.data.map(function (d) { return { day: d.day, keys: d.keys || [], rev: d.rev } }),
        partner: ctx.partner ? { uid: ctx.partner._id, nickname: ctx.partner.nickname, color: ctx.partner.color } : null
      })
    }

    /* ---- 推送：本地改动批量上来 ---- */
    if (action === 'push') {
      const items = Array.isArray(body.items) ? body.items.slice(0, PUSH_MAX) : []
      const now = Date.now()
      let applied = 0
      for (const it of items) {
        const rev = Number(it.rev) || 1
        const d = it.data || {}
        if (it.kind === 'entry') {
          const cid = String(it.cid || '')
          if (!cid) continue
          const cur = await entries.where({ pairId, cid }).get()
          const old = cur.data && cur.data[0]
          if (old && old.rev >= rev) continue
          const doc = { pairId, cid, uid, day: String(d.day || ''), t: Number(d.t) || now, hm: String(d.hm || ''), type: String(d.type || 'text'), text: String(d.text || '').slice(0, 2000), medias: Array.isArray(d.medias) ? d.medias.slice(0, 9) : [], amid: String(d.amid || ''), dur: Number(d.dur) || 0, bars: Array.isArray(d.bars) ? d.bars.slice(0, 80) : [], late: Number(d.late) || 0, rev, deleted: !!d.deleted, updatedAt: now }
          if (old) await entries.doc(old._id).update(doc)
          else await entries.add(Object.assign({ createdAt: now }, doc))
          applied++
        } else if (it.kind === 'daystate') {
          const day = String(it.day || '')
          if (!day) continue
          const cur = await daystates.where({ pairId, day, uid }).get()
          const old = cur.data && cur.data[0]
          if (old && old.rev >= rev) continue
          const doc = { pairId, day, uid, sealed: !!d.sealed, mood: Number(d.mood) || 3, moodSet: !!d.moodSet, rev, updatedAt: now }
          if (old) await daystates.doc(old._id).update(doc)
          else await daystates.add(Object.assign({ createdAt: now }, doc))
          applied++
        } else if (it.kind === 'daykeys') {
          const day = String(it.day || '')
          if (!day) continue
          const cur = await daykeys.where({ pairId, day }).get()
          const old = cur.data && cur.data[0]
          if (old && old.rev >= rev) continue
          const doc = { pairId, day, keys: Array.isArray(d.keys) ? d.keys.slice(0, 12).map(function (s) { return String(s).slice(0, 120) }) : [], rev, updatedAt: now }
          if (old) await daykeys.doc(old._id).update(doc)
          else await daykeys.add(Object.assign({ createdAt: now }, doc))
          applied++
        }
      }
      return ok({ applied, since: now })
    }

    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了：' + (e.message || e), 'EXC')
  }
}
