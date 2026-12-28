/* 与云函数的 HTTP 通信。
   四个云函数（user / pair / sync / media）都在 HBuilderX 里开启了 URL 化之后，
   把空间的地址填进 DEFAULT_BASE（或在「我们」页的服务器设置里填一次）即可。
   token 放在请求体里一起发；所有响应都带 serverTime 供同步校准时钟。 */
import { reactive } from 'vue'

const BASE_KEY = 'diary.cloud.base'
const TOKEN_KEY = 'diary.cloud.token'

/* 部署完成后把空间地址写死在这里（例如 'https://mp-xxxx.bspapp.com'），打包出来开箱即用 */
export const DEFAULT_BASE = 'https://env-00jy776vqnxf.dev-hz.cloudbasefunction.cn'

export const cloud = reactive({
  base: '',
  on: false          // 配好了地址才算开
})

let token = ''
try { token = uni.getStorageSync(TOKEN_KEY) || '' } catch (e) { }
try { cloud.base = uni.getStorageSync(BASE_KEY) || '' } catch (e) { }
if (!cloud.base && DEFAULT_BASE) setBase(DEFAULT_BASE)
cloud.on = !!cloud.base

export function setBase(url) {
  cloud.base = String(url || '').trim().replace(/\/+$/, '')
  cloud.on = !!cloud.base
  try { cloud.base ? uni.setStorageSync(BASE_KEY, cloud.base) : uni.removeStorageSync(BASE_KEY) } catch (e) { }
}

export function getToken() { return token }
export function setToken(t) {
  token = t || ''
  try { token ? uni.setStorageSync(TOKEN_KEY, token) : uni.removeStorageSync(TOKEN_KEY) } catch (e) { }
}

/* token 失效（服务端回 AUTH）时的统一出口：谁注册谁处理（sync.js 注册，弹提示+停同步+清会话） */
let onAuth = null
export function setAuthHandler(fn) { onAuth = fn }

/* 调一个云函数。出错时抛 {code, msg}，网络类错误 code 是 'NET'。
   timeoutMs：长轮询这类要挂着的调用给更长的超时。
   onTask：把请求任务交出去（调用方可 abort 掐断挂起的请求） */
export function api(path, body, timeoutMs, onTask) {
  if (!cloud.on) return Promise.reject({ code: 'OFF', msg: '云服务还没配置好' })
  const usedToken = token   // 记下这次请求用的是哪个 token：登出/换号后，旧请求的迟到的 AUTH 不作数
  return new Promise(function (resolve, reject) {
    // settle：手动落定。abort 在部分平台不触发 fail 回调，掐断挂起请求时必须能手动收尾，
    // 不然 await 永远挂起、busy 标志卡死
    const settleErr = function (err) { reject(err) }
    const task = uni.request({
      url: cloud.base + '/http/' + path,
      method: 'POST',
      timeout: timeoutMs || 20000,
      header: { 'content-type': 'application/json' },
      data: Object.assign({ token: usedToken }, body || {}),
      success(r) {
        const d = r.data
        if (r.statusCode !== 200 || !d) { reject({ code: 'NET', msg: '连不上服务器（' + r.statusCode + '）' }); return }
        if (!d.ok) {
          // 只有「当前会话」的请求被拒才触发登出清理；旧 token 的在途响应直接忽略，
          // 不然新账号刚登进来，会被上一个账号的过期响应把资料又清一遍
          if (d.code === 'AUTH' && onAuth && usedToken === token) onAuth()
          reject({ code: d.code || 'ERR', msg: d.msg || '出错了' })
          return
        }
        resolve(d)
      },
      fail() { reject({ code: 'NET', msg: '网络不通，稍后再试' }) }
    })
    if (onTask && task) { try { onTask(task, settleErr) } catch (e) { } }
  })
}
