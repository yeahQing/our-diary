'use strict'
/* 配对：生成邀请码 / 输码或扫码绑定 / 查看配对信息 / 解除配对
   一个人同时只能和一个账号配对。解除配对后云端旧数据保留但不再可访问，重新配对会开一个新的同步空间。 */

const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const pairs = db.collection('pairs')

const CODE_MS = 15 * 60 * 1000
/* 关系标签白名单：客户端的可选值就这六个，服务端也卡一道 */
const RELATIONS = ['大学室友', '挚友', '搭子', '家人', '情侣', '同事']

function ok(data) { return { ok: true, serverTime: Date.now(), data: data === undefined ? null : data } }
function fail(msg, code) { return { ok: false, code: code || 'ERR', msg: msg || '', serverTime: Date.now() } }
function readBody(event) {
  let b = event.body
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}') } catch (e) { b = {} } }
  return b || {}
}
function randHex(n) { return crypto.randomBytes(n).toString('hex') }

const TOKEN_MS = 30 * 24 * 3600 * 1000
async function authUid(token) {
  if (!token) return null
  const r = await db.collection('tokens').where({ token: String(token) }).get()
  const t = r.data && r.data[0]
  if (!t) return null
  if (Date.now() - t.at > TOKEN_MS) return null
  await db.collection('tokens').doc(t._id).update({ at: Date.now() })   // 等 写完再返回，30 天滑动续期才真的生效
  return t.uid
}
async function findPair(uid) {
  const r = await pairs.where({ members: uid }).get()
  return (r.data && r.data[0]) || null
}
function partnerView(u) {
  return { uid: u._id, nickname: u.nickname, color: u.color, avatar: u.avatar || '' }
}

const BIND_MAX = 5
const BIND_LOCK_MS = 10 * 60 * 1000
/* 猜码失败：计数 +1，满 5 次锁 10 分钟（和登录的锁定一个规格） */
async function bindFail(uid, curFails, msg, code) {
  const n = (Number(curFails) || 0) + 1
  const patch = { bindFails: n }
  if (n >= BIND_MAX) { patch.bindLockUntil = Date.now() + BIND_LOCK_MS; patch.bindFails = 0 }
  try { await users.doc(uid).update(patch) } catch (e) { }
  if (patch.bindLockUntil) return fail('输错的次数太多了，10 分钟后再试', 'LOCK')
  return fail(msg + '（还剩 ' + (BIND_MAX - n) + ' 次机会）', code)
}

exports.main = async function (event) {
  const body = readBody(event)
  const action = body.action
  try {
    const uid = await authUid(body.token)
    if (!uid) return fail('登录已过期，请重新登录', 'AUTH')
    const meR = await users.doc(uid).get()
    const me = meR.data && meR.data[0]
    if (!me) return fail('账号不存在了', 'NO_USER')

    /* 生成我的邀请码 */
    if (action === 'invite') {
      if (await findPair(uid)) return fail('你们已经配对过了', 'PAIRED')
      const code = String(100000 + (crypto.randomBytes(4).readUInt32BE(0) % 900000))
      await users.doc(uid).update({ inviteCode: code, inviteExpire: Date.now() + CODE_MS })
      return ok({ code, expire: Date.now() + CODE_MS })
    }

    /* 用对方的邀请码绑定。
       防猜码：6 位数字只有 90 万种，15 分钟窗口里不限次就能被脚本枚举，
       所以和登录一样：错 5 次锁 10 分钟（锁的是尝试者自己，锁不了别人）。 */
    if (action === 'bind') {
      if (me.pairId || await findPair(uid)) return fail('你们已经配对过了', 'PAIRED')
      if (me.bindLockUntil && me.bindLockUntil > Date.now()) {
        const m = Math.ceil((me.bindLockUntil - Date.now()) / 60000)
        return fail('输错的次数太多了，' + m + ' 分钟后再试', 'LOCK')
      }
      const code = String(body.code || '').trim().slice(0, 12)
      const r = await users.where({ inviteCode: code }).get()
      const other = r.data && r.data[0]
      if (!other || other._id === uid) return bindFail(uid, me.bindFails, '邀请码不对', 'CODE')
      if (!other.inviteExpire || other.inviteExpire < Date.now()) return bindFail(uid, me.bindFails, '邀请码已过期，让 TA 再生成一个', 'EXPIRE')
      if (other.pairId || await findPair(other._id)) return fail('对方已经和别人配对了', 'PAIRED')
      const ins = await pairs.add({ members: [uid, other._id], createdBy: uid, createdAt: Date.now(), relation: RELATIONS.indexOf(String(body.relation || '')) >= 0 ? String(body.relation) : '' })
      // 并发绑定兜底：同一个组合只留最早的那份，多余的删掉并让用户重试
      const dup = await pairs.where({ members: uid }).get()
      const mine = (dup.data || []).filter(function (p) { return p.members.indexOf(other._id) >= 0 })
      if (mine.length > 1) {
        mine.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0) })
        for (const p of mine.slice(1)) await pairs.doc(p._id).remove()
        return fail('刚才绑定撞车了，请再试一次', 'RACE')
      }
      await users.doc(uid).update({ inviteCode: '', inviteExpire: 0, bindFails: 0, bindLockUntil: 0, pairId: ins.id })
      await users.doc(other._id).update({ inviteCode: '', inviteExpire: 0, pairId: ins.id })
      return ok({ pairId: ins.id, partner: partnerView(other) })
    }

    /* 以下都要先配对 */
    const pair = await findPair(uid)
    if (action === 'unbind') {
      if (pair) {
        await pairs.doc(pair._id).remove()
        // pairId 也要清掉，不然两个人之后都再也无法绑定新的配对
        const otherUid = pair.members.find(function (x) { return x !== uid })
        try { await users.doc(uid).update({ pairId: '' }) } catch (e) { }
        if (otherUid) { try { await users.doc(otherUid).update({ pairId: '' }) } catch (e) { } }
      }
      return ok()
    }
    if (!pair) return fail('还没有配对', 'NO_PAIR')
    const otherUid = pair.members.find(function (x) { return x !== uid })
    const otherR = await users.doc(otherUid).get()
    const other = otherR.data && otherR.data[0]

    /* 关系标签：一方提议（relationPending），另一方同意才落成 relation。
       提议人再点同一个值 = 撤回；待处理提议存在时另一方不能另提（先同意或拒绝）。 */
    if (action === 'setRelation') {
      const value = String(body.value || '').slice(0, 8)
      if (RELATIONS.indexOf(value) < 0) return fail('不在可选的关系里', 'BAD_VALUE')
      if (pair.relationPending && pair.relationBy && pair.relationBy !== uid) return fail('TA 有一个待你处理的关系修改，先去「我们」页同意或拒绝', 'PENDING')
      if ((pair.relationPending || '') === value) {
        // 点自己提的同一个值：撤回提议
        await pairs.doc(pair._id).update({ relationPending: '', relationBy: '' })
        return ok({ relation: pair.relation || '', pending: '' })
      }
      if ((pair.relation || '') === value) {
        await pairs.doc(pair._id).update({ relationPending: '', relationBy: '' })
        return ok({ relation: value, pending: '' })
      }
      await pairs.doc(pair._id).update({ relationPending: value, relationBy: uid })
      return ok({ relation: pair.relation || '', pending: value })
    }
    if (action === 'relationReply') {
      if (!pair.relationPending || !pair.relationBy || pair.relationBy === uid) return fail('没有待你处理的关系修改', 'NO_PENDING')
      const accept = !!body.accept
      const newRel = accept ? pair.relationPending : (pair.relation || '')
      await pairs.doc(pair._id).update({ relation: newRel, relationPending: '', relationBy: '' })
      return ok({ relation: newRel, pending: '', accepted: accept })
    }

    if (action === 'info') {
      return ok({
        pairId: pair._id,
        me: { uid, nickname: me.nickname, color: me.color, avatar: me.avatar || '' },
        partner: other ? partnerView(other) : null,
        relation: pair.relation || '',
        relationPending: pair.relationPending || '',
        relationBy: pair.relationBy || '',
        createdAt: pair.createdAt
      })
    }
    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了，稍后再试', 'EXC')
  }
}
