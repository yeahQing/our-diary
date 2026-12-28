'use strict'
/* 照片和语音的上传 / 按需下载。
   文件以 base64 存在 media 表里，条目里只放 media id（mid）。
   只能取到「自己 pair」的文件；不生成公开 URL。单个文件上限约 500KB（客户端已压缩）。 */

const db = uniCloud.database()
const pairs = db.collection('pairs')
const media = db.collection('media')

const TOKEN_MS = 30 * 24 * 3600 * 1000
const MAX_B64 = 700000        // base64 字符数上限（约 525KB 二进制）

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
  return (r.data && r.data[0]) || null
}

exports.main = async function (event) {
  const body = readBody(event)
  const action = body.action
  try {
    const uid = await authUid(body.token)
    if (!uid) return fail('登录已过期，请重新登录', 'AUTH')
    const pair = await requirePair(uid)
    if (!pair) return fail('还没有配对，先去「我们」页配对', 'NO_PAIR')
    const pairId = pair._id

    /* 上传 */
    if (action === 'put') {
      const kind = body.kind === 'audio' ? 'audio' : 'photo'
      const mime = String(body.mime || (kind === 'audio' ? 'audio/mp3' : 'image/jpeg')).slice(0, 60)
      const data = String(body.data || '')
      if (data.length > MAX_B64) return fail('文件太大，传不上去', 'SIZE')
      if (!data) return fail('文件内容是空的', 'EMPTY')
      const ins = await media.add({ pairId, uid, kind, mime, data, createdAt: Date.now() })
      return ok({ mid: ins.id })
    }

    /* 下载 */
    if (action === 'get') {
      const mid = String(body.mid || '')
      if (!mid || mid.length > 64) return fail('文件不存在', 'NO')   // 非法 id 直接拒，别让它砸进 doc() 抛内部异常
      const r = await media.doc(mid).get()
      const m = r.data && r.data[0]
      if (!m || m.pairId !== pairId) return fail('文件不存在', 'NO')
      return ok({ mid: m._id, kind: m.kind, mime: m.mime, data: m.data })
    }

    return fail('未知操作', 'ACTION')
  } catch (e) {
    return fail('服务器开小差了，稍后再试', 'EXC')
  }
}
