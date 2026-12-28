'use strict'
/* 备份链接：把本机全部记录打包成一份云端快照，生成「恢复链接」。
   链接 = ourdiary://backup/i=<rid>&k=<key>，rid 是快照地址，key 是读取密钥：
   只有拿着完整链接（并且已登录）的人才能恢复，丢一个链接不会泄露全部日记。
   每个账号只保留最新一份快照，重新生成会替换旧的。 */
const crypto = require('crypto')
const db = uniCloud.database()
const backups = db.collection('backups')

const TOKEN_MS = 30 * 24 * 3600 * 1000
const MAX_DATA = 400000          // 快照 JSON 字符数上限（纯文本记录足够，照片不在备份里）
const LINK_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'   // 去掉易混字符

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
  await db.collection('tokens').doc(t._id).update({ at: Date.now() })
  return t.uid
}
function randId(n) {
  let s = ''
  for (let i = 0; i < n; i++) s += LINK_CHARS[crypto.randomBytes(1)[0] % LINK_CHARS.length]
  return s
}

exports.main = async function (event) {
  const body = readBody(event)
  const action = body.action
  try {
    const uid = await authUid(body.token)
    if (!uid) return fail('登录已过期，请重新登录', 'AUTH')

    /* 生成备份链接：快照存云端，返回链接串 */
    if (action === 'create') {
      const data = body.data
      if (!data || typeof data !== 'object' || !data.months) return fail('备份内容不对', 'BAD_DATA')
      const s = JSON.stringify(data)
      if (s.length > MAX_DATA) return fail('记录太多，备份装不下（文字记录一般够用，照片不在备份里）', 'SIZE')
      // 一个账号只留最新一份：先清旧的再存新的
      await backups.where({ uid }).remove()
      const rid = randId(10)
      const key = randId(20)
      await backups.add({ rid: rid, key: key, uid: uid, data: data, createdAt: Date.now() })
      return ok({ link: 'ourdiary://backup/i=' + rid + '&k=' + key, createdAt: Date.now() })
    }

    /* 恢复：凭完整链接取回快照。也要登录——链接泄露给陌生人也无法使用 */
    if (action === 'get') {
      const link = String(body.link || '')
      // 生成出来的格式是 .../i=<rid>&k=<key>，i= 前面是斜杠，别要求 ? 或 & 开头
      const m = link.match(/i=([a-z0-9]+)&k=([a-z0-9]+)/i)
      if (!m) return fail('链接格式不对，复制完整的备份链接再试', 'BAD_LINK')
      const r = await backups.where({ rid: m[1].toLowerCase(), key: m[2].toLowerCase() }).get()
      const doc = r.data && r.data[0]
      if (!doc) return fail('没有找到这份备份，链接可能不完整或已被替换', 'NO')
      return ok({ data: doc.data, createdAt: doc.createdAt })
    }

    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了，稍后再试', 'EXC')
  }
}
