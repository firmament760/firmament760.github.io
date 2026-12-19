# 天穹博客 · Aurora Blog

一个唯美的**纯静态**博客，用 Markdown 写文章，托管在 GitHub Pages，评论走 GitHub Discussions。
没有后端、没有数据库、没有构建平台锁定——`git push` 就是发布。

![技术栈](https://img.shields.io/badge/stack-HTML%2FCSS%2FJS-informational)
![托管](https://img.shields.io/badge/host-GitHub%20Pages-181717)
![评论](https://img.shields.io/badge/comments-giscus-7b6cf6)
![依赖](https://img.shields.io/badge/dependencies-3-brightgreen)

---

## ✨ 特性一览

| | 说明 |
|---|---|
| 🎨 **唯美视觉** | 暮色极光配色，纸纹质感 + 极光渐变，衬线中文标题，大留白，全站缓慢过渡 |
| 🌙 **双主题** | 浅色「暮色」/ 深色「夜航」，手动切换并记忆，也跟随系统偏好 |
| ✍️ **写作** | 纯 Markdown，front matter 支持封面 / 标签 / 置顶 / 草稿 / 摘要 / 更新时间 |
| 🖼️ **插图** | 一行 Markdown 搞定：自动居中、圆角投影、alt 变图注、懒加载、点击灯箱放大 |
| 🎵 **音乐** | 自托管音频播放器，悬浮在页底，**翻页不中断**；正文可用短代码插单曲或歌单 |
| 💬 **评论** | giscus（GitHub Discussions 驱动），登录 GitHub 即可留言，数据在你自己的仓库 |
| 🔍 **搜索** | 全站离线索引，`Ctrl/⌘ + K` 唤起，标题/标签/正文加权排序，不依赖任何搜索服务 |
| 📑 **目录** | 文章 H2/H3 自动生成 TOC，滚动高亮当前章节 |
| 📰 **归档** | 首页分页 + 标签筛选、时间线归档、标签云检索 |
| 📷 **相册** | 瀑布流 + 灯箱，图片清单用 JSON 维护 |
| 📡 **订阅** | 自动生成 RSS 2.0 / sitemap.xml / robots.txt |
| 🚀 **部署** | GitHub Actions 一键自动构建发布，也支持推 `dist/` 到 `gh-pages` 分支 |
| ♿ **健壮性** | 语义标签、键盘可达、`:focus-visible`、`prefers-reduced-motion`、打印样式、构建后自检 |
| 📦 **零外部请求** | marked / highlight.js / 图标全部本地化，**不引任何 CDN**，断网也能完整运行 |

---

## 🚀 三步上线

### 1. 改配置

打开 `site.config.js`，把这些改成你自己的：

```js
title: '你的博客名',
author: '你的名字',
siteUrl: 'https://你的用户名.github.io/你的仓库名',
repo: { owner: '你的用户名', name: '你的仓库名', branch: 'main' },
```

### 2. 推送到 GitHub

```bash
npm install
git init && git add . && git commit -m "init blog"
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

然后到仓库 **Settings → Pages → Build and deployment**：
- **Source** 选 `GitHub Actions`

等一两分钟，Actions 跑完就能打开了。

> 不想用 Actions？也可以本地 `npm run build` 后，把 `dist/` 推到 `gh-pages` 分支，
> 然后在 Pages 设置里选 `Deploy from a branch` → `gh-pages` / `/ (root)`。

### 3. 接通评论（可选但推荐）

1. 仓库 **Settings → General → Features → Discussions** 打勾
2. 安装 [giscus app](https://github.com/apps/giscus)，只授权这一个仓库
3. 打开 <https://giscus.app/zh-CN>，填入仓库名，拿到 `repo` / `repoId` / `category` / `categoryId`
4. 填进 `site.config.js` 的 `comments`，把 `enabled` 改成 `true`，重新构建推送

没配置之前，评论区块会显示一段友好的提示而不是报错。

---

## ✍️ 日常写作

### 新建一篇文章

在 `posts/` 下建一个 `.md` 文件：

```markdown
---
title: 文章标题
date: 2027-03-05
tags: [随笔, 摄影]
cover: assets/img/你的封面.jpg
excerpt: 不写就自动从正文截取。
pinned: false
draft: false
---

正文从这里开始，标准 Markdown。

> 引用块会用衬线斜体。

![图注写在 alt 里，会自动显示在图片下方](assets/img/photo.jpg)
```

只有 `title` 是必填的。`draft: true` 的文章不会被构建上线，可以先攒着。

### 插入音乐

先在 `assets/js/playlist.json` 里登记（`src` 留空 = 演示模式，UI 正常但不发声），然后在正文写：

```markdown
:::music 0
这句会作为备注显示在歌手名后面
:::

:::playlist 深夜写字歌单
0,2,4
:::
```

数字是 `playlist.json` 里 `tracks` 的下标，从 0 开始。

### 本地预览

```bash
npm run dev        # 构建 + 起本地服务器 http://localhost:4321
npm run build      # 只构建到 dist/
```

`npm run build` 结束时会**自动自检**：所有内部链接和资源引用是否有效，失效会列出来。

---

## 🎨 换配色

`assets/css/theme.css` 里备了两套现成配色——**青瓷**（清冷水墨）和**旧信纸**（暖褐复古）。
把对应那段注释取消掉就换了；想自己做配色，照着 `:root` 里的变量改色值即可，全站会跟着变（包括深色模式）。

---

## 📁 目录结构

```
aurora-blog/
├── site.config.js              ← 所有站点配置（必改）
├── posts/                      ← 你的文章（Markdown）
│   └── *.md
├── assets/
│   ├── css/
│   │   ├── style.css           ← 主样式（设计系统全在这里）
│   │   ├── theme.css           ← 可选换肤配色
│   │   └── highlight-theme.css ← 代码块配色
│   ├── js/
│   │   ├── core.js             ← 主题/搜索/播放器/特效
│   │   ├── app.js              ← 列表页与文章页渲染
│   │   │   ├── photos.json         ← 相册清单
│   ├── playlist.json       ← 歌单（往 tracks 里加歌，改成空数组就是没音乐）
│   │   ├── marked.min.js       ← 本地化，不引 CDN
│   │   └── highlight.min.js
│   ├── icons/sprite.svg        ← SVG 图标雪碧图
│   ├── img/                    ← 封面、配图、相册图
│   └── music/                  ← 放你自己的 mp3（现在是空的，README 说明了怎么放）
├── scripts/
│   ├── build.js                ← 生成器（零框架）
│   ├── template.js             ← HTML 模板
│   ├── markdown.js             ← Markdown + 音乐短代码
│   └── check.js                ← 构建后自检
├── .github/workflows/deploy.yml← Actions 自动部署
├── index.html                  ← 本地兜底页（无需构建也能打开看说明）
└── dist/                       ← 构建产物（已 gitignore）
```

---

## 🧩 常见问题

**Q：非要 Node 吗？**
只在**你本地构建**时需要（Node 18+）。线上是纯静态文件，访问者不需要任何运行时。也可以用 GitHub Actions 构建，那连本地 Node 都不用装。

**Q：能不用 Actions，直接推 HTML 吗？**
能。`.nojekyll` 已经在模板里处理好，把 `dist/` 内容推到 `gh-pages` 分支即可。

**Q：图片放多少合适？**
GitHub 仓库建议控制在 1GB 以内。上传前压一下：`sips -Z 1600 -s formatOptions 82 img/*.jpg`（macOS 自带）。

**Q：域名想换成自己的？**
在仓库 Settings → Pages → Custom domain 填域名，再把 `site.config.js` 的 `siteUrl` 改成新地址，重新构建。同时把 `public/` 下放一个 `CNAME` 文件（内容就是你的域名）——构建时它会被复制到 `dist/`。

**Q：访问统计怎么办？**
静态站的诚实答案是：要么接第三方（会引入外部请求，违背本站零外链原则），要么看 GitHub 的流量数据（仓库 Insights → Traffic）。我选后者。

**Q：评论会写代码注入吗？**
giscus 由 GitHub 官方生态维护，评论内容在 iframe 沙箱内渲染，且不执行用户 HTML。

---

## 📄 License

MIT。拿去随便改，改出问题别找我 😉
