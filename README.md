<p align="center">
  <img src="app/src/static/appicon-512.png" width="120" alt="爱同框图标" />
</p>

<h1 align="center">爱同框 · Our Diary</h1>

<p align="center">
  <strong>一个只属于两个人的每日记录空间</strong><br/>
  随手记下今天所做、所见、所想，按天沉淀成每日关键记录，长期保存为两个人的共同回忆。
</p>

<p align="center">
  uni-app · Vue 3 · 一套代码跑通 H5 / Android App / 微信小程序 · uniCloud 云端同步
</p>

<p align="center">
  <a href="https://github.com/yeahQing/our-diary/actions/workflows/ci.yml"><img src="https://github.com/yeahQing/our-diary/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Platform-H5%20%7C%20Android%20%7C%20%E5%BE%AE%E4%BF%A1%E5%B0%8F%E7%A8%8B%E5%BA%8F-4C8CBF" alt="Platform">
  <img src="https://img.shields.io/badge/Node.js-18%2B-339933" alt="Node.js">
  <img src="https://img.shields.io/badge/License-%E6%9C%AA%E8%AE%BE%E7%BD%AE-lightgrey" alt="License">
</p>

---

## ✨ 项目简介

「爱同框」面向两两绑定的任意关系——情侣、朋友、闺蜜、家人、搭子，关系标签由两人自定义。它不做打卡排名，也不逼人写长文：一条分享几秒钟就能发出去，时间轴上一张日卡就能看完一天，想看细节再点进去。所有记录云端同步、永久保存，并可随时导出备份。

## 🚀 核心特性

### 👥 双人绑定与账号体系
- 登录名 + 密码注册登录：已注册用户直进主界面，新注册用户走单屏引导
- 二维码 / 邀请码配对，附关系同意流，双方确认后才共建空间
- 两人对等：谁都能发、谁都能封存、谁都能改关键记录；各自专属色区分谁写的

### 📝 每日记录
- 文字 + 图片 + 语音条，心情等轻量标记，一天可发多条、随时追加
- 「封存今日」表示今天写完了，历史日期支持补记并标注
- 每日待办卡片，当天事项随手记
- 每日关键记录卡片：按天沉淀，可编辑

### 🔁 实时同步与回溯
- 自适应轮询增量同步，对方发出一条，这边很快就能看到
- 回忆时间轴：按月分组倒序，支持日历回溯与当日详情查看

### 🗄️ 数据安全
- uniCloud 云端存储，数据库 schema / index 全量入库
- 备份链接制：一键生成备份，数据不丢
- 浅色 / 深色双主题，温暖治愈视觉风格

## 🏗️ 架构总览

```mermaid
flowchart LR
    A[uni-app 客户端<br/>H5 / Android / 微信小程序] --> B[user 云函数<br/>注册登录 / Token]
    A --> C[pair 云函数<br/>配对 / 关系同意]
    A --> D[sync 云函数<br/>自适应轮询增量同步]
    A --> E[media 云函数<br/>图片 / 语音文件]
    A --> F[backup 云函数<br/>备份链接]
    B & C & D & E & F --> G[(uniCloud 数据库<br/>users / pairs / entries / daykeys<br/>daystates / todos / media / backups / tokens)]
```

## 📦 快速开始

### 环境要求

- Node.js 18+
- HBuilderX 4.x（用于运行 App 端、uniCloud 部署与安卓云打包）
- 微信开发者工具（调试微信小程序端时需要）

### 安装与运行

```bash
git clone https://github.com/yeahQing/our-diary.git
cd our-diary/app
npm install
```

各端运行（命令见 `app/package.json`）：

```bash
npm run dev:h5          # H5 开发
npm run dev:app         # Android App 开发（建议配合 HBuilderX 真机运行）
npm run dev:mp-weixin   # 微信小程序开发，产物在 dist/dev/mp-weixin
```

微信小程序端：用微信开发者工具导入 `app/dist/dev/mp-weixin` 目录预览；发布体验版则执行 `npm run build:mp-weixin` 后导入 `dist/build/mp-weixin`。

### uniCloud 后端部署

1. 用 HBuilderX 打开项目，在 `app/uniCloud-alipay` 上关联你的 uniCloud 服务空间（支付宝云）。
2. 右键 `cloudfunctions` 下各云函数（`user` / `pair` / `sync` / `media` / `backup`），选择「上传并运行」。
3. 右键 `database` 目录，上传全部 db schema 与 index 文件。

### App 打包

在 HBuilderX 中对项目执行「发行 → 原生 App-云打包」；应用图标由 `app/scripts/gen-app-icon.mjs` 从 `app/src/static/appicon-1024.png` 源图生成多尺寸 PNG（`npm run` 外直接 `node scripts/gen-app-icon.mjs` 重新生成）。

## 🤖 CI/CD

仓库配有 GitHub Actions（`.github/workflows/`）：

- **CI 编译校验**（`ci.yml`）：push / PR 时自动跑 H5 与微信小程序双端构建，顶部的 CI 徽章即来自该工作流的真实运行结果
- **GitHub Pages 部署**（`deploy-pages.yml`）：main 分支构建通过后自动把 H5 产物发布到 [https://yeahqing.github.io/our-diary/](https://yeahqing.github.io/our-diary/)
- **小程序产物存档**（`ci.yml`）：main 分支每次 push 会把 mp-weixin 构建产物存为 Actions Artifact（保留 14 天），从 Actions 页面下载后导入微信开发者工具即可上体验版

注意两点：

1. 首次启用 Pages 需在仓库 **Settings → Pages → Build and deployment → Source** 选择「GitHub Actions」。
2. H5 部署到 GitHub Pages 后，需在 uniCloud 控制台「跨域配置」白名单中加入 `https://yeahqing.github.io`，否则 H5 端的云端请求会被 CORS 拦截。

## 🗂️ 目录结构

```
├── app/                        # uni-app 主工程
│   ├── src/
│   │   ├── components/         # 视图组件（今日 / 回忆 / 我们 / 各功能面板）
│   │   ├── js/                 # store / sync / auth / cloud / audio 等逻辑层
│   │   ├── css/                # 主题与样式
│   │   ├── static/             # 应用图标与静态资源
│   │   └── pages/              # 页面入口（单页 + TabBar 结构）
│   ├── uniCloud-alipay/        # 云函数与数据库 schema / index
│   ├── scripts/gen-app-icon.mjs # 图标生成脚本
│   └── dist/                   # 编译产物（git 忽略）
├── prototype/                  # 高保真 HTML 原型（可直接打开预览）
└── docs/                       # 需求调研报告等文档
```

## ⌨️ 开发脚本

| 命令 | 说明 |
|---|---|
| `npm run dev:h5` | H5 端开发 |
| `npm run dev:app` | App 端开发 |
| `npm run dev:mp-weixin` | 微信小程序端开发 |
| `npm run build:h5` | H5 端构建 |
| `npm run build:app` | App 端构建 |
| `npm run build:mp-weixin` | 微信小程序端构建 |

## 📚 文档

- [需求调研报告](docs/01-需求调研报告.md)：需求确认、产品结构推演与设计决策记录
- `prototype/index.html`：浏览器直接打开即可查看高保真原型

## 📄 开源协议

本项目暂未设置开源协议，如需复用请先联系作者。
