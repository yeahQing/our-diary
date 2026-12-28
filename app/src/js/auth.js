/* 账号会话：注册 / 登录 / 退出 / 改密码 / 更新资料 / 配对信息。
   token 存在 cloud.js；这里维护展示用的会话状态，并持久化到本机
   （下次打开先按本机状态显示，再向云端核对）。 */
import { reactive } from 'vue'
import { api, setToken, getToken, setBase } from './cloud.js'

export const auth = reactive({
  on: false,                                  // 已登录
  uid: '', name: '', nickname: '', color: 0, avatar: '',
  paired: false, pairId: '', partner: null,   // partner: { uid, nickname, color }
  busy: false
})

const KEY = 'diary.auth'

function persist() {
  try {
    if (!auth.on) { uni.removeStorageSync(KEY); return }
    uni.setStorageSync(KEY, { uid: auth.uid, name: auth.name, nickname: auth.nickname, color: auth.color, avatar: auth.avatar, paired: auth.paired, pairId: auth.pairId, partner: auth.partner })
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
    auth.avatar = s.avatar || ''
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
      // 自己的昵称/专属色/头像以云端存的为准：登录后马上要用这份身份，不能依赖某个接口刚好带回了头像
      if (d.me) {
        if (d.me.nickname) auth.nickname = d.me.nickname
        if (d.me.color !== undefined && d.me.color !== null) auth.color = d.me.color || 0
        if (d.me.avatar !== undefined && d.me.avatar !== null) auth.avatar = d.me.avatar || ''
      }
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
  auth.avatar = p.avatar || ''
  auth.on = true
  persist()
}

export async function register(name, password, nickname, color, avatar) {
  const r = await api('user', { action: 'register', name, password, nickname, color, avatar })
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

/* 登录/注册完成的交接回调。
   别用组件事件：auth.on 一变真，外层立刻切页面把登录页卸载了，
   卸载后的 $emit 不可靠（done 事件会丢）——改走模块级回调。 */
let loginDoneHandler = null
export function setLoginDoneHandler(fn) { loginDoneHandler = fn }
export function fireLoginDone(mode) { if (loginDoneHandler) loginDoneHandler({ mode: mode }) }

/* token 失效（30 天没活跃，或服务端作废）：本地会话立即作废，等用户重新登录。
   由 cloud.js 的 AUTH 分支触发，这里不再调任何云接口。 */
export function expireSession() {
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

export async function setProfile(nickname, color, avatar) {
  const body = { action: 'setProfile' }
  if (nickname !== undefined) body.nickname = nickname
  if (color !== undefined) body.color = color
  if (avatar !== undefined) body.avatar = avatar
  const r = await api('user', body)
  const p = r.data.profile
  auth.nickname = p.nickname
  auth.color = p.color
  auth.avatar = p.avatar || ''
  persist()
  return p
}

/* 邀请码配对 */
export async function makeInvite() {
  const r = await api('pair', { action: 'invite' })
  return r.data            // { code, expire }
}
/* TA 改了昵称/专属色：同步引擎 pull 合并时顺手刷新登录缓存，
   否则「已和『xxx』配对」这类读 auth.partner 的地方要重登才更新 */
export function updatePartnerCache(nickname, color) {
  if (!auth.partner) return
  if (nickname !== undefined) auth.partner.nickname = nickname
  if (color !== undefined) auth.partner.color = color
  persist()
}
export async function bindByCode(code, relation) {
  const r = await api('pair', { action: 'bind', code, relation })
  auth.paired = true
  auth.pairId = r.data.pairId
  auth.partner = r.data.partner
  persist()
  return r.data            // { pairId, partner }
}

/* 关系标签：一方提议、另一方同意（服务端 pair.relationPending）。
   返回 { relation, pending }——pending 非空即提议已挂起 */
export function proposeRelation(value) {
  return api('pair', { action: 'setRelation', value }).then(function (r) { return r.data })
}
export function replyRelation(accept) {
  return api('pair', { action: 'relationReply', accept }).then(function (r) { return r.data })
}
export async function unbind() {
  const r = await api('pair', { action: 'unbind' })
  auth.paired = false
  auth.pairId = ''
  auth.partner = null
  persist()
  return r
}
