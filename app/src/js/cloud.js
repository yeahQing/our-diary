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

/* 调一个云函数。出错时抛 {code, msg}，网络类错误 code 是 'NET' */
export function api(path, body) {
  if (!cloud.on) return Promise.reject({ code: 'OFF', msg: '云服务还没配置好' })
  return new Promise(function (resolve, reject) {
    uni.request({
      url: cloud.base + '/http/' + path,
      method: 'POST',
      timeout: 20000,
      header: { 'content-type': 'application/json' },
      data: Object.assign({ token: token }, body || {}),
      success(r) {
        const d = r.data
        if (r.statusCode !== 200 || !d) { reject({ code: 'NET', msg: '连不上服务器（' + r.statusCode + '）' }); return }
        if (!d.ok) { reject({ code: d.code || 'ERR', msg: d.msg || '出错了' }); return }
        resolve(d)
      },
      fail() { reject({ code: 'NET', msg: '网络不通，稍后再试' }) }
    })
  })
}
