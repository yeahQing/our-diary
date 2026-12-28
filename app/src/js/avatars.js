/* 内置头像：12 个手绘小脸（线条风）。
   画法统一：奶油色脸底 + 暖墨线条 + 固定色腮红，不跟随专属色——
   这样铺在 16 个专属色圆底上都不会糊（专属色只负责圆底）。
   头像本体只是 SVG 字符串，用 v-html 内联（和照片的占位画、icons.js 一个路数）；
   微信小程序端不支持，先回退成名字首字，PNG 化排到小程序版再做。 */

const INK = '#4A372B'      // 线条
const CREAM = '#FFF9F2'    // 脸底
const BLUSH = '#F5A8A0'    // 腮红
const S = 'stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'

/* 两只眼睛 + 腮红是标配，按坐标生成 */
function eyes(l, r, y) {
  return '<circle cx="' + l + '" cy="' + y + '" r="1.8" fill="' + INK + '"/><circle cx="' + r + '" cy="' + y + '" r="1.8" fill="' + INK + '"/>'
}
function blush(l, r, y) {
  return '<ellipse cx="' + l + '" cy="' + y + '" rx="2.6" ry="1.7" fill="' + BLUSH + '" opacity=".55"/><ellipse cx="' + r + '" cy="' + y + '" rx="2.6" ry="1.7" fill="' + BLUSH + '" opacity=".55"/>'
}
function smile(x, y, w) {
  return '<path d="M' + (x - w) + ' ' + y + ' Q' + x + ' ' + (y + w * 1.3) + ' ' + (x + w) + ' ' + y + '" fill="none" ' + S + '/>'
}

const ART = {
  /* 猫猫：尖耳朵 + 胡须 */
  cat:
    '<path d="M11 21 L14 7 L23 14" fill="' + CREAM + '" ' + S + '/><path d="M37 21 L34 7 L25 14" fill="' + CREAM + '" ' + S + '/>' +
    '<path d="M15 17 L16.5 11 L20.5 15 Z" fill="' + BLUSH + '" opacity=".5"/><path d="M33 17 L31.5 11 L27.5 15 Z" fill="' + BLUSH + '" opacity=".5"/>' +
    '<circle cx="24" cy="27" r="15" fill="' + CREAM + '" ' + S + '/>' +
    eyes(18.5, 29.5, 26) +
    '<circle cx="24" cy="29" r="1.2" fill="' + INK + '"/>' + smile(24, 31, 1.8) +
    '<path d="M8 26 L13 27 M8 30.5 L13 30 M40 26 L35 27 M40 30.5 L35 30" fill="none" ' + S + '/>' +
    blush(15, 33, 30),

  /* 兔兔：长耳朵 */
  rabbit:
    '<ellipse cx="18" cy="11" rx="4.2" ry="9.5" fill="' + CREAM + '" ' + S + ' transform="rotate(-8 18 11)"/>' +
    '<ellipse cx="30" cy="11" rx="4.2" ry="9.5" fill="' + CREAM + '" ' + S + ' transform="rotate(8 30 11)"/>' +
    '<ellipse cx="18" cy="12" rx="1.7" ry="4.5" fill="' + BLUSH + '" opacity=".5" transform="rotate(-8 18 12)"/>' +
    '<ellipse cx="30" cy="12" rx="1.7" ry="4.5" fill="' + BLUSH + '" opacity=".5" transform="rotate(8 30 12)"/>' +
    '<circle cx="24" cy="29" r="13.5" fill="' + CREAM + '" ' + S + '/>' +
    eyes(19.5, 28.5, 27.5) +
    '<circle cx="24" cy="30.8" r="1.1" fill="' + INK + '"/>' + smile(24, 32.4, 1.5) +
    blush(16.5, 31.5, 31),

  /* 熊熊：圆耳朵 + 突出的口鼻 */
  bear:
    '<circle cx="13" cy="13" r="5.5" fill="' + CREAM + '" ' + S + '/><circle cx="35" cy="13" r="5.5" fill="' + CREAM + '" ' + S + '/>' +
    '<circle cx="13" cy="13" r="2.3" fill="' + BLUSH + '" opacity=".45"/><circle cx="35" cy="13" r="2.3" fill="' + BLUSH + '" opacity=".45"/>' +
    '<circle cx="24" cy="27" r="14.5" fill="' + CREAM + '" ' + S + '/>' +
    '<ellipse cx="24" cy="31" rx="5.5" ry="4" fill="#FFFFFF" opacity=".65"/>' +
    eyes(18.5, 29.5, 25) +
    '<ellipse cx="24" cy="29.6" rx="1.9" ry="1.4" fill="' + INK + '"/><path d="M24 31.2 L24 32.8" fill="none" ' + S + '/>' + smile(24, 33.6, 1.6) +
    blush(15.5, 32.5, 29),

  /* 狐狸：尖脸 + 白口鼻 */
  fox:
    '<path d="M10 22 L13 6 L23 13 Z" fill="' + CREAM + '" ' + S + '/><path d="M38 22 L35 6 L25 13 Z" fill="' + CREAM + '" ' + S + '/>' +
    '<circle cx="24" cy="28" r="14" fill="' + CREAM + '" ' + S + '/>' +
    '<ellipse cx="24" cy="32" rx="7.5" ry="5.5" fill="#FFFFFF" opacity=".7"/>' +
    eyes(18.5, 29.5, 26) +
    '<circle cx="24" cy="29.5" r="1.6" fill="' + INK + '"/>' + smile(24, 33, 1.7) +
    blush(14.5, 33.5, 30),

  /* 青蛙：眼睛长在头顶 */
  frog:
    '<circle cx="15" cy="12" r="6" fill="' + CREAM + '" ' + S + '/><circle cx="33" cy="12" r="6" fill="' + CREAM + '" ' + S + '/>' +
    '<circle cx="15" cy="13" r="2" fill="' + INK + '"/><circle cx="33" cy="13" r="2" fill="' + INK + '"/>' +
    '<ellipse cx="24" cy="28" rx="16.5" ry="12.5" fill="' + CREAM + '" ' + S + '/>' +
    '<circle cx="21.5" cy="25" r="1" fill="' + INK + '"/><circle cx="26.5" cy="25" r="1" fill="' + INK + '"/>' +
    '<path d="M16 30 Q24 35.5 32 30" fill="none" ' + S + '/>' +
    blush(15.5, 32.5, 31.5),

  /* 小鸡：呆毛 + 三角嘴 */
  chick:
    '<path d="M20.5 13 Q21 8 24 11.5 Q25.5 6.5 27.5 12" fill="none" ' + S + '/>' +
    '<circle cx="24" cy="27" r="14" fill="#FFF3D6" ' + S + '/>' +
    eyes(19, 29, 25) +
    '<path d="M22.2 28 L25.8 28 L24 30.8 Z" fill="#E8A13A" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M10.5 27 Q8 30 10.5 33 M37.5 27 Q40 30 37.5 33" fill="none" ' + S + '/>' +
    blush(16.5, 31.5, 29.5),

  /* 鲸鱼：头顶喷水 */
  whale:
    '<path d="M24 13 Q21.5 8.5 17.5 9.5 M24 13 Q26.5 8.5 30.5 9.5" fill="none" stroke="#5FA8D8" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="16.5" cy="7" r="1.3" fill="#7FC4E8"/><circle cx="31.5" cy="7" r="1.3" fill="#7FC4E8"/>' +
    '<ellipse cx="24" cy="28" rx="16" ry="12" fill="#F2F8FC" ' + S + '/>' +
    eyes(18.5, 29.5, 27) +
    '<path d="M20.5 31 Q24 33.8 27.5 31" fill="none" ' + S + '/>' +
    '<path d="M8 27 Q5.5 28.5 8 30.5 M40 27 Q42.5 28.5 40 30.5" fill="none" ' + S + '/>' +
    blush(15.5, 32.5, 30),

  /* 太阳：光芒 + 笑脸 */
  sun:
    '<path d="M39 24 H44 M34.6 34.6 L38.1 38.1 M24 39 V44 M13.4 34.6 L9.9 38.1 M9 24 H4 M13.4 13.4 L9.9 9.9 M24 9 V4 M34.6 13.4 L38.1 9.9" fill="none" ' + S + '/>' +
    '<circle cx="24" cy="24" r="11" fill="#FFD98A" ' + S + '/>' +
    eyes(20.5, 27.5, 22.5) + smile(24, 26, 2) + blush(18.5, 29.5, 25),

  /* 月亮：弯弯的 + 打瞌睡 */
  moon:
    '<path d="M31 8 A18.4 18.4 0 1 0 31 40 A16.6 16.6 0 1 0 31 8 Z" fill="#FFE9A8" ' + S + '/>' +
    '<path d="M39 12 v5 M36.5 14.5 h5 M40 26 v5 M37.5 28.5 h5" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
    '<path d="M14.5 21.5 Q16.5 23.5 18.5 21.5" fill="none" ' + S + '/>' + smile(17, 27.5, 1.8) + blush(13.5, 22, 24.5),

  /* 云朵：软乎乎的一朵 */
  cloud:
    '<path d="M14.5 34 Q7 34 7 27.5 Q7 21.8 12.8 21.2 Q13.8 13.8 21.8 13.8 Q28.8 13.8 30.8 20 Q37.3 19.6 39.3 25 Q41.3 30.4 36 33.8 Q34.6 34 33.5 34 Z" fill="#FFFFFF" ' + S + '/>' +
    eyes(19, 27, 25) + smile(23.5, 28, 1.8) + blush(15.5, 30.5, 27.5),

  /* 小花：五瓣 + 有表情的花心 */
  flower:
    '<ellipse cx="24" cy="13" rx="5.6" ry="8" fill="#F9C4D0" stroke="' + INK + '" stroke-width="2"/>' +
    '<ellipse cx="24" cy="13" rx="5.6" ry="8" fill="#F9C4D0" stroke="' + INK + '" stroke-width="2" transform="rotate(72 24 23)"/>' +
    '<ellipse cx="24" cy="13" rx="5.6" ry="8" fill="#F9C4D0" stroke="' + INK + '" stroke-width="2" transform="rotate(144 24 23)"/>' +
    '<ellipse cx="24" cy="13" rx="5.6" ry="8" fill="#F9C4D0" stroke="' + INK + '" stroke-width="2" transform="rotate(216 24 23)"/>' +
    '<ellipse cx="24" cy="13" rx="5.6" ry="8" fill="#F9C4D0" stroke="' + INK + '" stroke-width="2" transform="rotate(288 24 23)"/>' +
    '<circle cx="24" cy="23" r="6.8" fill="#FFD98A" stroke="' + INK + '" stroke-width="2"/>' +
    '<circle cx="21.8" cy="21.8" r="1.2" fill="' + INK + '"/><circle cx="26.2" cy="21.8" r="1.2" fill="' + INK + '"/>' +
    '<path d="M22 24.4 Q24 26.2 26 24.4" fill="none" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/>',

  /* 饭团：海苔 + 害羞 */
  onigiri:
    '<path d="M24 8 Q27 8 29.5 12.5 L40.5 31 Q43 36 38.5 38.5 Q36 40 24 40 Q12 40 9.5 38.5 Q5 36 7.5 31 L18.5 12.5 Q21 8 24 8 Z" fill="' + CREAM + '" ' + S + '/>' +
    '<rect x="19.5" y="32" width="9" height="8" rx="1.5" fill="#41503F"/>' +
    eyes(19.5, 28.5, 23.5) + smile(24, 26, 1.5) + blush(15.5, 32.5, 27)
}

/* 对外：列表（选择器用）+ 取 SVG（渲染用） */
export const AVATARS = [
  { id: 'cat', name: '猫猫' }, { id: 'rabbit', name: '兔兔' }, { id: 'bear', name: '熊熊' },
  { id: 'fox', name: '狐狸' }, { id: 'frog', name: '青蛙' }, { id: 'chick', name: '小鸡' },
  { id: 'whale', name: '鲸鱼' }, { id: 'sun', name: '太阳' }, { id: 'moon', name: '月亮' },
  { id: 'cloud', name: '云朵' }, { id: 'flower', name: '小花' }, { id: 'onigiri', name: '饭团' }
]

const cache = {}
export function avatarArt(id) {
  if (!id || !ART[id]) return ''
  if (!cache[id]) cache[id] = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + ART[id] + '</svg>'
  return cache[id]
}
