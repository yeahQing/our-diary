/* 备份链接：生成云端快照链接 / 凭链接恢复。
   快照含全部文字记录、心情、封存、关键记录（照片本体不在备份里，只带引用；
   恢复要在同一个配对空间内，照片才显示得出来）。
   恢复是「合并」：已有内容不动，缺的补上，旧的旧版本被新版本覆盖——不会删掉本机多出来的内容。 */
import { api } from './cloud.js'
import { S, ensureDay, findEntry, insertEntry, touch } from './store.js'
import { monthOf } from './util.js'

/* 打一份本机快照：只留有意义的字段，本机临时路径不进备份 */
export function buildSnapshot() {
  const months = {}
  Object.keys(S.months).forEach(function (mk) {
    months[mk] = S.months[mk].map(function (e) {
      return {
        id: e.id, by: e.by, k: e.k, t: e.t, hm: e.hm, type: e.type,
        text: e.text || '',
        photos: (e.photos || []).map(function (p) { return { mid: p.mid || '' } }),
        amid: e.amid || '', dur: e.dur || 0, bars: e.bars || null, late: e.late || 0, rev: e.rev || 1
      }
    })
  })
  const days = {}
  Object.keys(S.days).forEach(function (k) {
    const d = S.days[k]
    days[k] = { p: d.p || {}, keys: d.keys || null, keysRev: d.keysRev || 0, backfill: !!d.backfill, weather: d.weather || '' }
  })
  return {
    app: '爱同框备份', v: 1, at: new Date().toISOString(),
    profile: { name: S.profile.name, color: S.profile.color, avatar: S.profile.avatar, relation: S.profile.relation },
    days: days, months: months
  }
}

/* 生成备份链接（要登录；服务端一个账号只留最新一份） */
export function createBackup() {
  return api('backup', { action: 'create', data: buildSnapshot() }).then(function (r) { return r.data })
}

/* 凭链接取回快照并合并进本机。返回 { added, updated } */
export function restoreFromLink(link) {
  return api('backup', { action: 'get', link: link }).then(function (r) {
    return mergeSnapshot(r.data.data)
  })
}

function mergeSnapshot(data) {
  let added = 0, updated = 0
  const touched = {}
  Object.keys(data.months || {}).forEach(function (mk) {
    ;(data.months[mk] || []).forEach(function (e) {
      const cur = findEntry(e.id)
      if (!cur) {
        insertEntry({
          id: e.id, by: e.by, k: e.k, t: e.t, hm: e.hm, type: e.type || 'text',
          text: e.text || '',
          photos: (e.photos || []).map(function (p) { return { mid: p.mid || '', src: '' } }),
          amid: e.amid || '', dur: e.dur || 0, bars: e.bars || null, late: e.late || 0, rev: e.rev || 1
        })
        added++
        touched[mk] = true
      } else if ((e.rev || 1) > (cur.rev || 1)) {
        cur.text = e.text || ''
        cur.rev = e.rev || 1
        cur.late = e.late || 0
        updated++
        touched[mk] = true
      }
    })
  })
  Object.keys(touched).forEach(function (mk) { touch('m', mk) })

  Object.keys(data.days || {}).forEach(function (k) {
    const dd = data.days[k] || {}
    const d = ensureDay(k)
    Object.keys(dd.p || {}).forEach(function (pid) {
      const pp = dd.p[pid]
      const cur = d.p[pid]
      if (!cur || (pp.rev || 0) > (cur.rev || 0)) d.p[pid] = { sealed: !!pp.sealed, mood: pp.mood || 3, moodSet: !!pp.moodSet, rev: pp.rev || 1 }
    })
    if ((dd.keysRev || 0) > (d.keysRev || 0)) {
      d.keys = (dd.keys || []).slice()
      d.keysRev = dd.keysRev || 1
    }
    d.backfill = d.backfill || !!dd.backfill
    d.weather = d.weather || dd.weather || ''
  })
  touch('days')
  return { added: added, updated: updated }
}
