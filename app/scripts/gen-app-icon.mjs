/* 开发脚本：生成应用图标（两人日记）。
   设计语言沿用 src/css/theme.css 的品牌主题：米色纸面 + 两人专属色（--me 陶土红 / --them 松绿）。
   构图：一颗心左右分色（左 me 红、右 them 绿），中间一道奶油色缝线把两个人缝在一起。
   运行：node scripts/gen-app-icon.mjs
   输出到 src/static/：appicon-1024/512/192.png（PWA 与安卓打包）、apple-touch-icon.png（iOS 加主屏）。 */
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

/* 1024 母版。留了约 18% 安全边距，iOS/安卓裁圆角不会切到内容 */
const SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="glow" cx="512" cy="430" r="640" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFFEF8"/>
      <stop offset="1" stop-color="#F7EEDF"/>
    </radialGradient>
    <linearGradient id="halfL" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C4634E"/>
      <stop offset="1" stop-color="#A84B39"/>
    </linearGradient>
    <linearGradient id="halfR" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5AA184"/>
      <stop offset="1" stop-color="#47826C"/>
    </linearGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="18"/>
    </filter>
  </defs>
  <rect width="1024" height="1024" fill="#FBF6EE"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>
  <ellipse cx="512" cy="688" rx="270" ry="30" fill="#603E28" opacity="0.10" filter="url(#soft)"/>
  <g transform="translate(512,420) scale(1.9)">
    <path d="M 0,-60 C -14,-88 -44,-104 -72,-104 C -114,-104 -140,-74 -140,-38 C -140,8 -96,44 0,116 Z" fill="url(#halfL)"/>
    <path d="M 0,-60 C 14,-88 44,-104 72,-104 C 114,-104 140,-74 140,-38 C 140,8 96,44 0,116 Z" fill="url(#halfR)"/>
  </g>
  <g transform="translate(512,0)" stroke="#FFF6E4" stroke-width="12" stroke-linecap="round" stroke-dasharray="1 32" fill="none">
    <line x1="0" y1="332" x2="0" y2="596"/>
  </g>
</svg>`

const outDir = join(here, '../src/static')
const jobs = [
  { file: 'appicon-1024.png', w: 1024 },
  { file: 'appicon-512.png', w: 512 },
  { file: 'appicon-192.png', w: 192 },
  { file: 'apple-touch-icon.png', w: 180 }   // iOS「添加到主屏幕」约定的文件名
]
for (const j of jobs) {
  const r = new Resvg(SVG, { fitTo: { mode: 'width', value: j.w }, background: 'rgba(0,0,0,0)' })
  writeFileSync(join(outDir, j.file), r.render().asPng())
  console.log('生成 ' + j.file)
}
