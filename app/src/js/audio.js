/* 语音的播放和录制，以及照片的保存位置 */
import { reactive } from 'vue'

/* ---------- 播放 ---------- */
export const PLAY = reactive({ id: null, left: 0 })   // 正在播放哪一条；left 是还剩几秒（播放中当倒计时显示）
let ctx = null, simTimer = 0, tickTimer = 0, tickStart = 0

function stopTick() {
  clearInterval(tickTimer)
  tickTimer = 0
}
function startTick(dur) {
  stopTick()
  tickStart = Date.now()
  PLAY.left = Math.max(1, Math.round(dur))
  tickTimer = setInterval(function () {
    PLAY.left = Math.max(0, Math.round(dur - (Date.now() - tickStart) / 1000))
    if (PLAY.left <= 0) stopTick()     // 兜底：声音的结束事件没来也让倒计时先归零
  }, 250)
}
function stopAll() {
  if (ctx) { try { ctx.stop() } catch (e) { } }
  clearTimeout(simTimer)
  stopTick()
  PLAY.id = null
  PLAY.left = 0
}
function onOver() {
  stopTick()
  PLAY.id = null
  PLAY.left = 0
}

/* 点一下语音气泡：正在播就停，没在播就播 */
export function togglePlay(e) {
  if (PLAY.id === e.id) { stopAll(); return }
  stopAll()
  PLAY.id = e.id
  if (e.audio) {
    if (!ctx) {
      ctx = uni.createInnerAudioContext()
      ctx.onEnded(onOver)
      ctx.onError(onOver)
    }
    ctx.src = e.audio
    ctx.play()
    startTick(e.dur || 0)
    return
  }
  // 没有声音文件的语音（演示记录，或录制失败的）只让波形动 2.6 秒
  simTimer = setTimeout(onOver, 2600)
  startTick(Math.min(e.dur || 2.6, 2.6))
}

/* ---------- 录制 ---------- */
let mgr = null, onStop = null, onStartFail = null

function recorder() {
  if (mgr) return mgr
  // #ifdef APP-PLUS || H5
  try {
    mgr = uni.getRecorderManager()
    mgr.onStop(function (res) {
      const cb = onStop
      onStop = null
      onStartFail = null
      if (cb) cb(res && res.tempFilePath ? res.tempFilePath : '')
    })
    mgr.onError(function () {
      const sf = onStartFail
      const cb = onStop
      onStartFail = null
      onStop = null
      if (sf) sf()   // 录音失败（最常见是麦克风权限被拒）要明确告诉调用方，不能装没事
      if (cb) cb('')
    })
  } catch (e) {
    mgr = null
  }
  // #endif
  return mgr
}
/* 开始录音。拿不到麦克风（没权限、平台不支持）时回调 onFail，调用方据此复位 UI、不发声语音条目 */
export function recStart(onFail) {
  const m = recorder()
  if (!m) { if (onFail) onFail(); return }
  onStop = null
  onStartFail = onFail || null
  try {
    m.start({ format: 'mp3', duration: 60000, sampleRate: 16000, encodeBitRate: 48000, numberOfChannels: 1 })
  } catch (e) {
    onStartFail = null
    if (onFail) onFail()
  }
}
/* 结束录音，得到保存在本机的声音文件路径；没录到或保存失败时 reject（调用方提示，不发空语音） */
export function recStop() {
  return new Promise(function (resolve, reject) {
    const m = recorder()
    if (!m) { reject(new Error('no recorder')); return }
    let done = false
    const fin = function (path) {
      if (done) return
      done = true
      if (!path) { reject(new Error('empty')); return }
      saveAudio(path).then(resolve, reject)
    }
    onStop = function (path) { fin(path) }
    try { m.stop() } catch (e) { fin('') }
    setTimeout(function () { fin('') }, 2500)
  })
}
/* 取消录音，不保存 */
export function recCancel() {
  onStartFail = null
  onStop = function () { }
  try { recorder().stop() } catch (e) { }
}

/* 临时文件存成正式文件，下次打开还在。存不上就 reject——存个临时路径进去，系统清了缓存记录就裂了 */
export function saveAudio(temp) {
  return new Promise(function (resolve, reject) {
    // #ifdef APP-PLUS || MP-WEIXIN
    uni.saveFile({
      tempFilePath: temp,
      success: function (r) { r.savedFilePath ? resolve(r.savedFilePath) : reject(new Error('save fail')) },
      fail: function () { reject(new Error('save fail')) }
    })
    // #endif
    // #ifdef H5
    h5ToData(temp, resolve)
    // #endif
  })
}

/* 选出来的照片存成可长期持有的文件。App 端先把原图压到 1280px——
   原图好几 MB，不压的话 base64 上传基本必超时（网页版本来就会缩图） */
export function savePhoto(temp) {
  return new Promise(function (resolve, reject) {
    // #ifdef APP-PLUS
    uni.compressImage({
      src: temp,
      quality: 80,
      compressedWidth: 1280,
      success: function (r) { persistFile(r.tempFilePath || temp, resolve, reject) },
      fail: function () { persistFile(temp, resolve, reject) }
    })
    // #endif
    // #ifdef MP-WEIXIN
    persistFile(temp, resolve, reject)
    // #endif
    // #ifdef H5
    h5ToData(temp, resolve, true, reject)
    // #endif
  })
}
// #ifdef APP-PLUS || MP-WEIXIN
function persistFile(temp, resolve, reject) {
  uni.saveFile({
    tempFilePath: temp,
    success: function (r) { r.savedFilePath ? resolve(r.savedFilePath) : reject(new Error('save fail')) },
    fail: function () { reject(new Error('save fail')) }
  })
}
// #endif

/* ---------- 仅网页版：浏览器里选到的图片是一个临时地址，关掉页面就失效，转成可以直接保存的内容 ---------- */
// #ifdef H5
function h5ToData(src, done, shrink, fail) {
  const img = new Image()
  img.onload = function () {
    try {
      let w = img.naturalWidth, h = img.naturalHeight
      const max = 1280
      if (shrink && (w > max || h > max)) { const k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k) }
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      c.getContext('2d').drawImage(img, 0, 0, w, h)
      done(shrink ? c.toDataURL('image/jpeg', 0.82) : c.toDataURL('image/png'))
    } catch (e) {
      if (fail) fail()      // 照片画不出来就明确失败，别把临时地址存进记录里
      else done(src)
    }
  }
  img.onerror = function () {
    // 照片读不出来：直接失败；录音得到的是声音文件不是图片：读成 dataURI 保存
    if (shrink && fail) { fail(); return }
    try {
      fetch(src).then(function (r) { return r.blob() }).then(function (b) {
        const fr = new FileReader()
        fr.onload = function () { done(fr.result) }
        fr.onerror = function () { done(src) }
        fr.readAsDataURL(b)
      }).catch(function () { done(src) })
    } catch (e) { done(src) }
  }
  img.src = src
}
// #endif
