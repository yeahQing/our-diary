/* 账号会话：注册 / 登录 / 退出 / 改密码 / 更新资料 / 配对信息。
   token 存在 cloud.js；这里维护展示用的会话状态，并持久化到本机
   （下次打开先按本机状态显示，再向云端核对）。 */
import { reactive } from 'vue'
import { api, setToken, getToken, setBase } from './cloud.js'

export const auth = reactive({
  on: false,                                  // 已登录
  uid: '', name: '', nickname: '', color: 0,
  paired: false, pairId: '', partner: null,   // partner: { uid, nickname, color }
  busy: false
})

const KEY = 'diary.auth'

function persist() {
  try {
    if (!auth.on) { uni.removeStorageSync(KEY); return }
    uni.setStorageSync(KEY, { uid: auth.uid, name: auth.name, nickname: auth.nickname, color: auth.color, paired: auth.paired, pairId: auth.pairId, partner: auth.partner })
  } catch (e) { }
}

/* 启动时恢复登录态（先信本机，云端核对放在后台做） */
export function initAuth() {
  let s = null
  try { s = uni.getStorageSync(KEY) } catch (e) { }
  if (s && getToken()) {
    auth.on = true
    auth.uid = s.uid || ''
    auth.name = s.name || ''
    auth.nickname = s.nickname || ''
    auth.color = s.color || 0
    auth.paired = !!s.paired
    auth.pairId = s.pairId || ''
    auth.partner = s.partner || null
  }
  return refreshPair()
}

/* 向云端核对配对信息；拿不到（没网）就保持本机状态 */
export function refreshPair() {
  if (!auth.on || !getToken()) return Promise.resolve(null)
  return api('pair', { action: 'info' }).then(function (r) {
    const d = r.data
    auth.paired = !!d
    if (d) {
      auth.pairId = d.pairId || ''
      auth.partner = d.partner || null
    } else {
      auth.pairId = ''
      auth.partner = null
    }
    persist()
    return d
  }).catch(function () { return null })
}

function adoptProfile(p) {
  auth.uid = p.uid
  auth.name = p.name
  auth.nickname = p.nickname
  auth.color = p.color || 0
  auth.on = true
  persist()
}

export async function register(name, password, nickname, color) {
  const r = await api('user', { action: 'register', name, password, nickname, color })
  setToken(r.data.token)
  adoptProfile(r.data.profile)
  return r.data.profile
}

export async function login(name, password) {
  const r = await api('user', { action: 'login', name, password })
  setToken(r.data.token)
  adoptProfile(r.data.profile)
  return r.data.profile
}

export async function logout() {
  try { await api('user', { action: 'logout' }) } catch (e) { }
  setToken('')
  auth.on = false
  auth.uid = ''
  auth.name = ''
  auth.paired = false
  auth.pairId = ''
  auth.partner = null
  persist()
}

export async function changePw(oldPassword, newPassword) {
  const r = await api('user', { action: 'changePw', oldPassword, newPassword })
  setToken('')     // 云端已把所有 token 作废
  auth.on = false
  auth.paired = false
  auth.pairId = ''
  auth.partner = null
  persist()
  return r
}

export async function setProfile(nickname, color) {
  const r = await api('user', { action: 'setProfile', nickname, color })
  const p = r.data.profile
  auth.nickname = p.nickname
  auth.color = p.color
  persist()
  return p
}

/* 邀请码配对 */
export async function makeInvite() {
  const r = await api('pair', { action: 'invite' })
  return r.data            // { code, expire }
}
export async function bindByCode(code) {
  const r = await api('pair', { action: 'bind', code })
  auth.paired = true
  auth.pairId = r.data.pairId
  auth.partner = r.data.partner
  persist()
  return r.data            // { pairId, partner }
}
export async function unbind() {
  const r = await api('pair', { action: 'unbind' })
  auth.paired = false
  auth.pairId = ''
  auth.partner = null
  persist()
  return r
}
