/* 开发脚本：把 src/js/icons.js 里的 SVG 图标批量转成 PNG，供微信小程序端用 <image> 显示。
   运行：node scripts/gen-mp-icons.mjs
   输出到 src/static/icons/<名字>-<色>.png（小程序不支持 v-html，App/H5 端不受影响）。 */
import { Resvg } from '@resvg/resvg-js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const icons = await import(pathToFileURL(join(here, '../src/js/icons.js')).href)

/* 四种颜色，覆盖小程序里图标的所有使用场景 */
const COLORS = {
  ink: '#3A2B24',        // 常规图标（浅色主题的墨色）
  inkLight: '#F3EAE0',   // 深色主题的墨色
  accent: '#B8523F',      // 强调红（垃圾桶等）
  mint: '#2F8F6E',        // 成功绿（提示、封存完成）
  white: '#FFFFFF',       // 彩色底上的图标（大对勾、按钮里）
  purple: '#A855F7'       // 关键记录的点缀紫
}
/* 浏览器里靠 CSS 补的三件事：currentColor 换色、xmlns 命名空间、线性描边样式。
   线宽统一用 2（和元素样式里最常用的值一致）。 */
function paint(svg, color) {
  let s = svg.split('currentColor').join(color)
  s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  s = s.replace(/<svg([^>]*)>/, '<svg$1><g fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">')
  s = s.replace(/<\/svg>\s*$/, '</g></svg>')
  return s
}

const outDir = join(here, '../src/static/icons')
mkdirSync(outDir, { recursive: true })

const jobs = []
const add = (name, svg) => {
  for (const [ck, cv] of Object.entries(COLORS)) {
    jobs.push({ file: name + '-' + ck + '.png', svg: paint(svg, cv) })
  }
}

for (const [group, map] of [['icon', icons.ICON], ['tab', icons.TAB_ICON]]) {
  for (const [n, svg] of Object.entries(map || {})) add(group + '-' + n, svg)
}
for (const n of ['ARROW', 'X12', 'PLUS', 'MIC', 'SEND', 'TRASH', 'LOCK', 'SPARK', 'X24', 'T_OK', 'T_BK', 'CHEV_L', 'CHEV_R', 'SUN', 'MOON', 'CLOUD', 'CHECK16', 'CHECK34']) {
  add(n.toLowerCase(), icons[n])
}
/* 演示照片的插画只在 H5/App 用 SVG，小程序用渐变色块，不在转换范围 */

let okN = 0, fail = []
for (const j of jobs) {
  try {
    const r = new Resvg(j.svg, { fitTo: { mode: 'width', value: 96 }, background: 'rgba(0,0,0,0)' })
    writeFileSync(join(outDir, j.file), r.render().asPng())
    okN++
  } catch (e) {
    fail.push(j.file + ': ' + e.message)
  }
}
console.log('生成 ' + okN + ' 个 PNG 到 src/static/icons/')
if (fail.length) console.log('失败：\n' + fail.join('\n'))
