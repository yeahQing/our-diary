'use strict'
/* 配对：生成邀请码 / 输码或扫码绑定 / 查看配对信息 / 解除配对
   一个人同时只能和一个账号配对。解除配对后云端旧数据保留但不再可访问，重新配对会开一个新的同步空间。 */

const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const pairs = db.collection('pairs')

const CODE_MS = 15 * 60 * 1000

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
  db.collection('tokens').doc(t._id).update({ at: Date.now() })
  return t.uid
}
async function findPair(uid) {
  const r = await pairs.where({ members: uid }).get()
  return (r.data && r.data[0]) || null
}
function partnerView(u) {
  return { uid: u._id, nickname: u.nickname, color: u.color }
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

    /* 用对方的邀请码绑定 */
    if (action === 'bind') {
      if (await findPair(uid)) return fail('你们已经配对过了', 'PAIRED')
      const code = String(body.code || '').trim()
      const r = await users.where({ inviteCode: code }).get()
      const other = r.data && r.data[0]
      if (!other || other._id === uid) return fail('邀请码不对', 'CODE')
      if (!other.inviteExpire || other.inviteExpire < Date.now()) return fail('邀请码已过期，让 TA 再生成一个', 'EXPIRE')
      if (await findPair(other._id)) return fail('对方已经和别人配对了', 'PAIRED')
      const ins = await pairs.add({ members: [uid, other._id], createdBy: uid, createdAt: Date.now() })
      await users.doc(uid).update({ inviteCode: '', inviteExpire: 0 })
      await users.doc(other._id).update({ inviteCode: '', inviteExpire: 0 })
      return ok({ pairId: ins.id, partner: partnerView(other) })
    }

    /* 以下都要先配对 */
    const pair = await findPair(uid)
    if (action === 'unbind') {
      if (pair) await pairs.doc(pair._id).remove()
      return ok()
    }
    if (!pair) return fail('还没有配对', 'NO_PAIR')
    const otherUid = pair.members.find(function (x) { return x !== uid })
    const otherR = await users.doc(otherUid).get()
    const other = otherR.data && otherR.data[0]

    if (action === 'info') {
      return ok({
        pairId: pair._id,
        me: { uid, nickname: me.nickname, color: me.color },
        partner: other ? partnerView(other) : null,
        createdAt: pair.createdAt
      })
    }
    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了：' + (e.message || e), 'EXC')
  }
}
