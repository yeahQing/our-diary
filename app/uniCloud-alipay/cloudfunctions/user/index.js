'use strict'
/* 账号：注册 / 登录 / 退出 / 改密码 / 资料
   轻量自建账号（不依赖 uni-id）：密码 scrypt 加盐哈希，token 存 tokens 表、30 天滑动过期。
   连续错 5 次锁 10 分钟。所有响应都带 serverTime，客户端用它校准同步时钟。 */

const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const tokens = db.collection('tokens')

const TOKEN_MS = 30 * 24 * 3600 * 1000     // token 有效期，用一次续一次
const LOCK_MS = 10 * 60 * 1000             // 连续失败后的锁定时长
const MAX_FAIL = 5

function ok(data) { return { ok: true, serverTime: Date.now(), data: data === undefined ? null : data } }
function fail(msg, code) { return { ok: false, code: code || 'ERR', msg: msg || '', serverTime: Date.now() } }
function randHex(n) { return crypto.randomBytes(n).toString('hex') }
function hashPw(pw, salt) { return crypto.scryptSync(String(pw), salt, 32).toString('hex') }

function readBody(event) {
  let b = event.body
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}') } catch (e) { b = {} } }
  return b || {}
}

/* token → uid；顺带滑动续期 */
async function authUid(token) {
  if (!token) return null
  const r = await tokens.where({ token: String(token) }).get()
  const t = r.data && r.data[0]
  if (!t) return null
  if (Date.now() - t.at > TOKEN_MS) { await tokens.doc(t._id).remove(); return null }
  await tokens.doc(t._id).update({ at: Date.now() })
  return t.uid
}

function cleanProfile(u) {
  return { uid: u._id, name: u.uname, nickname: u.nickname, color: u.color, avatar: u.avatar || '' }
}

exports.main = async function (event) {
  const body = readBody(event)
  const action = body.action
  try {
    /* ---- 注册 ---- */
    if (action === 'register') {
      const uname = String(body.name || '').trim().toLowerCase()
      const pw = String(body.password || '')
      if (!/^[a-z0-9_]{3,20}$/.test(uname)) return fail('登录名要 3~20 位小写字母、数字或下划线', 'NAME')
      if (pw.length < 6 || pw.length > 64) return fail('密码要 6~64 位', 'PW')
      const dup = await users.where({ uname }).count()
      if (dup.total > 0) return fail('这个名字已经被注册了，换一个', 'DUP')
      const salt = randHex(16)
      const doc = {
        uname,
        salt,
        pwHash: hashPw(pw, salt),
        nickname: String(body.nickname || uname).slice(0, 12) || uname,
        color: Math.max(0, Math.min(15, body.color | 0)),
        avatar: String(body.avatar || '').slice(0, 12),
        createdAt: Date.now(),
        inviteCode: '',
        inviteExpire: 0,
        failCount: 0,
        lockUntil: 0,
        bindFails: 0,
        bindLockUntil: 0,
        pairId: ''
      }
      let ins
      try {
        ins = await users.add(doc)
      } catch (ie) {
        // 两个人同时注册同一个名字：count 查重拦不住并发，靠 uname_unique 索引兜底
        return fail('这个名字已经被注册了，换一个', 'DUP')
      }
      const uid = ins.id
      const token = randHex(24)
      await tokens.add({ token, uid, at: Date.now() })
      return ok({ token, profile: { uid, name: uname, nickname: doc.nickname, color: doc.color } })
    }

    /* ---- 登录 ---- */
    if (action === 'login') {
      const uname = String(body.name || '').trim().toLowerCase()
      const pw = String(body.password || '')
      const r = await users.where({ uname }).get()
      const u = r.data && r.data[0]
      if (!u) return fail('没有这个账号', 'NO_USER')
      if (u.lockUntil && u.lockUntil > Date.now()) {
        const m = Math.ceil((u.lockUntil - Date.now()) / 60000)
        return fail('失败次数太多，' + m + ' 分钟后再试', 'LOCKED')
      }
      if (u.pwHash !== hashPw(pw, u.salt)) {
        const n = (u.failCount || 0) + 1
        await users.doc(u._id).update(n >= MAX_FAIL ? { failCount: 0, lockUntil: Date.now() + LOCK_MS } : { failCount: n })
        return fail('密码不对', 'PW')
      }
      await users.doc(u._id).update({ failCount: 0, lockUntil: 0 })
      const token = randHex(24)
      await tokens.add({ token, uid: u._id, at: Date.now() })
      return ok({ token, profile: cleanProfile(u) })
    }

    /* ---- 以下都要登录 ---- */
    const uid = await authUid(body.token)
    if (!uid) return fail('登录已过期，请重新登录', 'AUTH')
    const meR = await users.doc(uid).get()
    const me = meR.data && meR.data[0]
    if (!me) return fail('账号不存在了', 'NO_USER')

    if (action === 'logout') {
      await tokens.where({ token: String(body.token) }).remove()
      return ok()
    }
    if (action === 'profile') {
      return ok({ profile: cleanProfile(me) })
    }
    if (action === 'setProfile') {
      const upd = {}
      if (body.nickname !== undefined) upd.nickname = String(body.nickname).slice(0, 12)
      if (body.color !== undefined) upd.color = Math.max(0, Math.min(15, body.color | 0))
      if (body.avatar !== undefined) upd.avatar = String(body.avatar).slice(0, 12)
      await users.doc(uid).update(upd)
      return ok({ profile: Object.assign(cleanProfile(me), upd) })
    }
    if (action === 'changePw') {
      const oldPw = String(body.oldPassword || ''), newPw = String(body.newPassword || '')
      if (me.pwHash !== hashPw(oldPw, me.salt)) return fail('旧密码不对', 'PW')
      if (newPw.length < 6 || newPw.length > 64) return fail('新密码要 6~64 位', 'PW')
      const salt = randHex(16)
      await users.doc(uid).update({ salt, pwHash: hashPw(newPw, salt) })
      await tokens.where({ uid }).remove()          // 改密码后所有设备重新登录
      return ok()
    }
    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了，稍后再试', 'EXC')
  }
}
