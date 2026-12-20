#!/usr/bin/env node
/* =========================================================
 *  build.js —— 把 posts/*.md 编译成纯静态站点
 *  产物：
 *    index.html / archives.html / tags.html / music.html
 *    video.html / gallery.html / tools.html / about.html / 404.html
 *    post/*.html
 *    assets/js/posts-data.js  文章数据（前端渲染）
 *    assets/js/site-data.js   配置注入
 *    assets/js/videos-data.js 视频数据
 *    assets/js/photos-data.js 相册数据
 *    search-index.json / feed.xml / sitemap.xml / robots.txt
 *  用法：
 *    npm run build            构建到 dist/
 *    npm run build -- --serve 构建后起本地预览（http://localhost:4321）
 * ========================================================= */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const matter = require('gray-matter');

const ROOT = path.join(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'posts');
const OUT = path.join(ROOT, 'dist');
const cfg = require(path.join(ROOT, 'site.config.js'));
const tpl = require('./template.js');
const md = require('./markdown.js');

const exists = (p) => fs.existsSync(p);
const read = (p) => fsp.readFile(p, 'utf8');
const write = async (p, s) => {
  await fsp.mkdir(path.dirname(p), { recursive: true });
  await fsp.writeFile(p, s, 'utf8');
};
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g,
  m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const log = (...a) => console.log('  \x1b[36m•\x1b[0m', ...a);
const ok = (...a) => console.log('  \x1b[32m✓\x1b[0m', ...a);
const warn = (...a) => console.log('  \x1b[33m!\x1b[0m', ...a);

/* =========================================================
 *  页面专属脚本 / CSS
 *  文件存在才引，不存在自动跳过（不会再 404）
 * ========================================================= */
function safeScript(file) {
  return exists(path.join(ROOT, 'assets/js', file))
    ? `<script src="assets/js/${file}" defer></script>` : '';
}
function safeStyle(file) {
  return exists(path.join(ROOT, 'assets/css', file))
    ? `<link rel="stylesheet" href="assets/css/${file}">` : '';
}
const PAGE_ASSETS = {
  video:   { js: ['video.js'],                    css: ['video.css'] },
  music:   { js: ['player.js', 'music.js'],       css: ['music.css', 'player.css'] },
  gallery: { js: ['gallery.js', 'lightbox.js'],  css: ['gallery.css'] },
  tools:   { js: ['tools.js'],                   css: ['tools.css'] }
};
function pageExtras(key, inline) {
  const a = PAGE_ASSETS[key] || { js: [], css: [] };
  return {
    extraScript: [inline || '', ...a.js.map(safeScript)].filter(Boolean).join('\n'),
    extraHead: a.css.map(safeStyle).filter(Boolean).join('\n')
  };
}

/* ---------- 复制静态资源 ---------- */
async function copyDir(src, dest, skip = []) {
  if (!exists(src)) return 0;
  let n = 0;
  await fsp.mkdir(dest, { recursive: true });
  for (const e of await fsp.readdir(src, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dest, e.name);
    if (e.isDirectory()) n += await copyDir(s, d, skip);
    else { await fsp.copyFile(s, d); n++; }
  }
  return n;
}

/* ---------- 读取文章 ---------- */
async function loadPosts() {
  if (!exists(POSTS_DIR)) return [];
  const files = (await fsp.readdir(POSTS_DIR)).filter(f => /\.(md|markdown)$/i.test(f));
  const posts = [];
  /* ★ playlist 只读一次（原来每篇文章都重读） */
  let playlist = null;
  try {
    playlist = JSON.parse(await read(path.join(ROOT, 'assets/js/playlist.json')));
  } catch (e) { playlist = null; }

  for (const file of files) {
    const raw = await read(path.join(POSTS_DIR, file));
    const { data, content } = matter(raw);
    const slug = data.slug || file.replace(/\.(md|markdown)$/i, '');
    const { html, toc } = md.render(content, playlist);
    posts.push({
      slug, file,
      title: data.title || slug,
      date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
      updated: data.updated ? new Date(data.updated).toISOString() : null,
      tags: [].concat(data.tags || data.tag || []).map(String),
      cover: data.cover || '',
      excerpt: data.excerpt || md.excerptOf(content, (cfg.display && cfg.display.excerptLength) || 110),
      pinned: !!data.pinned,
      draft: !!data.draft,
      html, toc,
      url: 'post/' + slug + '.html',
      wordCount: content.replace(/\s/g, '').length,
      raw: content
    });
  }
  return posts.sort((a, b) => new Date(b.date) - new Date(a.date));
}

/* ---------- 各页面 ---------- */
function buildHomePage(posts) {
  const visible = posts.filter(p => !p.draft);
  const body = `
  ${tpl.hero('', {})}
  <section class="section" id="latest">
    <div class="wrap">
      <div class="section-head">
        <h2 class="section-title">最近写下</h2>
        <p class="section-sub">按时间倒序 · 共 <b id="homeTotal">${visible.length}</b> 篇</p>
      </div>
      <div class="filter-bar" id="homeTagFilter"></div>
      <div class="post-grid" id="postGrid"></div>
      <nav class="pager" id="pager" aria-label="分页"></nav>
    </div>
  </section>
  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="card hover-lift reveal" style="padding:clamp(1.6rem,4vw,2.4rem);display:flex;flex-wrap:wrap;gap:1.4rem;align-items:center;justify-content:space-between">
        <div style="max-width:34em">
          <h3 style="margin:0 0 .5rem;font-family:var(--font-serif)">也想写点什么？</h3>
          <p style="margin:0;color:var(--ink-2);font-size:.92rem">
            在 <code>posts/</code> 里新建一个 <code>.md</code> 文件，写上标题和日期，<code>git push</code> 就行了。
            没有数据库、没有后台，文章就是文件，图片就在仓库里。
          </p>
        </div>
        <div style="display:flex;gap:.7rem;flex-wrap:wrap">
          <a class="btn btn-primary" href="https://github.com/${esc(cfg.repo.owner)}/${esc(cfg.repo.name)}/new/${esc(cfg.repo.branch || 'main')}/posts" target="_blank" rel="noopener">
            <svg aria-hidden="true"><use href="assets/icons/sprite.svg#i-edit"></use></svg>新建一篇文章
          </a>
          <a class="btn btn-ghost" href="archives.html">看全部归档</a>
        </div>
      </div>
    </div>
  </section>`;
  return tpl.page({
    title: '', depth: 0, canonical: 'index.html',
    body,
    ogImage: visible[0] && visible[0].cover
      ? 'https://' + cfg.repo.owner + '.github.io/' + cfg.repo.name + '/' + visible[0].cover : ''
  });
}

function buildArchivesPage() {
  const body = `
  ${tpl.pageHead('', { crumb: '归档', title: '时间线与归档', desc: '一共写了 <b id="archiveCount">0</b> 篇。按年份倒着翻，像翻一本旧相册。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap"><div class="timeline" id="archiveList"></div></div>
  </section>`;
  return tpl.page({ title: '归档', depth: 0, canonical: 'archives.html', body });
}

function buildTagsPage() {
  const body = `
  ${tpl.pageHead('', { crumb: '标签', title: '标签', desc: '用标签找东西，比回忆可靠。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap">
      <div class="tag-cloud" id="tagCloud"></div>
      <div id="tagPanel" style="margin-top:3rem"></div>
    </div>
  </section>`;
  return tpl.page({ title: '标签', depth: 0, canonical: 'tags.html', body });
}

function buildMusicPage() {
  let playlistTracks = [];
  try {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/js/playlist.json'), 'utf8'));
    playlistTracks = data.tracks || [];
  } catch (e) { warn('读取 playlist.json 失败：' + e.message); }

  const body = `
  ${tpl.pageHead('', { crumb: '音乐', title: '正在听', desc: '一些循环了很多遍的歌。播放器在页面底部，翻页也不会停。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap">
      <div class="comments-tip" id="musicTip" style="margin-bottom:2rem"></div>
      <div class="music-grid" id="musicList"></div>
    </div>
  </section>`;
  const extras = pageExtras('music',
    `<script>window.__PLAYLIST_TRACKS__ = ${JSON.stringify(playlistTracks)};</script>`);
  return tpl.page({
    title: '音乐', depth: 0, canonical: 'music.html',
    body, extraScript: extras.extraScript, extraHead: extras.extraHead
  });
}

/* ========== 视频页（★ 核心修复：挂上 video.js） ========== */
function buildVideoPage() {
  let videos = [];
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/js/videos.json'), 'utf8'));
    videos = Array.isArray(parsed) ? parsed : (parsed.videos || parsed.list || []);
    log('已加载视频清单：' + videos.length + ' 条');
  } catch (e) {
    warn('读取 videos.json 失败：' + e.message + '（视频页会是空的）');
  }
  const vcfg = (cfg && cfg.video) ? cfg.video : {};
  const body = `
  ${tpl.pageHead('', { crumb: '视频', title: '视频', desc: '一些看过很多遍的片子。外链与自托管都行，iframe 点封面才加载。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap">
      <div class="video-bar" id="videoBar"></div>
      <div class="video-grid" id="videoList"
           data-videos='${esc(JSON.stringify(videos))}'
           data-cfg='${esc(JSON.stringify(vcfg))}'></div>
      <div class="video-more" id="videoMore"></div>
    </div>
  </section>`;
  const extras = pageExtras('video',
    `<script>window.__VIDEO_LIST__ = ${JSON.stringify(videos)};
window.__VIDEO_CFG__  = ${JSON.stringify(vcfg)};</script>`);
  return tpl.page({
    title: '视频', depth: 0, canonical: 'video.html',
    body, extraScript: extras.extraScript, extraHead: extras.extraHead
  });
}
/* ========== 视频页结束 ========== */

function buildGalleryPage() {
  const body = `
  ${tpl.pageHead('', { crumb: '相册', title: '相册', desc: '拍糊的、过曝的、偶然撞上的光。点开看大图。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap"><div class="gallery" id="gallery"></div></div>
  </section>`;
  const extras = pageExtras('gallery');
  return tpl.page({
    title: '相册', depth: 0, canonical: 'gallery.html',
    body, extraScript: extras.extraScript, extraHead: extras.extraHead
  });
}

/* ========== 实用工具页 ========== */
function buildToolsPage() {
  let manifest = { tools: [] };
  try {
    const raw = fs.readFileSync(path.join(ROOT, 'assets/js/tools/index.json'), 'utf8');
    manifest = JSON.parse(raw);
    if (!Array.isArray(manifest.tools)) manifest.tools = [];
    log('已加载工具清单：' + manifest.tools.length + ' 个');
  } catch (e) {
    warn('读取 assets/js/tools/index.json 失败：' + e.message + '（工具页会是空的）');
  }
  const body = `
  ${tpl.pageHead('', { crumb: '实用工具', title: '实用工具', desc: '一堆纯前端小工具，不依赖服务器，数据不上传，关掉页面就清空。点开即用。' })}
  <section class="section" style="padding-top:2rem">
    <div class="wrap"><div class="tools-grid" id="toolsGrid"></div></div>
  </section>`;
  const extras = pageExtras('tools',
    `<script>window.TOOLS_MANIFEST = ${JSON.stringify(manifest)};</script>`);
  return tpl.page({
    title: '实用工具', depth: 0, canonical: 'tools.html',
    body, extraScript: extras.extraScript, extraHead: extras.extraHead
  });
}
/* ========== 结束 ========== */

function buildAboutPage() {
  const body = `
  ${tpl.pageHead('', { crumb: '关于', title: '关于这里', desc: '' })}
  <section class="section" style="padding-top:2.5rem">
    <div class="wrap wrap-narrow">
      <div class="about-hero" style="margin-bottom:3rem">
        <img class="about-avatar" data-avatar src="assets/img/avatar.svg" alt="${esc(cfg.author)}">
        <div>
          <h2 style="margin:0 0 .6rem">你好，我是${esc(cfg.author)}。</h2>
          <p style="color:var(--ink-2);margin:0">
            写点字，拍点照，听很多歌。这个博客没有推荐算法、没有埋点，
            所有文章都是仓库里的 Markdown 文件，所有图片都在自己的目录下——
            就算哪天 GitHub 不在了，把它们下载下来，也还是一堆能直接打开的纯文本😁。
                                                                                    ——————z曾某某 2026年12月13日16:44
          </p>
        </div>
      </div>

      <h3>关于这座小站</h3>
      <ul>
        <li><b>技术</b>：纯 HTML / CSS / JS，无框架、无后端。用 Node 脚本把 Markdown 编译成静态页，托管在 GitHub Pages。</li>
        <li><b>写作</b>：在 <code>posts/</code> 里建一个 <code>.md</code> 文件即可，支持封面、标签、置顶、草稿、音乐短代码。</li>
        <li><b>评论</b>：giscus（GitHub Discussions），登录 GitHub 就能留言，数据存在你自己的仓库里。</li>
        <li><b>主题</b>：右上角可切深色「夜航」模式，会记住选择；也跟随系统偏好。</li>
        <li><b>音乐</b>：自托管音频播放器在页底，翻页不中断；正文用 <code>:::music 0</code> 就能插一首歌。</li>
        <li><b>视频</b>：<a href="video.html">视频页</a>支持外链（B站/YouTube）与自托管 mp4；正文用 <code>:::video 0</code> 插一个。</li>
        <li><b>工具</b>：<a href="tools.html">实用工具</a>全是纯前端实现，不上传任何数据。</li>
        <li><b>搜索</b>：全站离线索引，Ctrl / ⌘ + K 唤起，不依赖任何搜索服务。</li>
        <li><b>订阅</b>：<a href="feed.xml">RSS</a> 随时可得。</li>
      </ul>

      <h3>写文章的快捷键</h3>
      <table>
        <thead><tr><th>操作</th><th>怎么做</th></tr></thead>
        <tbody>
          <tr><td>新建文章</td><td><code>posts/2027-春-某某事.md</code></td></tr>
          <tr><td>设置封面</td><td><code>cover: assets/img/xxx.svg</code></td></tr>
          <tr><td>插入图片</td><td><code>![图注](assets/img/xxx.jpg)</code>，alt 会自动变成图注</td></tr>
          <tr><td>文章里插歌</td><td><code>:::music 0</code> 说明文字 <code>:::</code>（数字是 playlist.json 下标）</td></tr>
          <tr><td>插入歌单</td><td><code>:::playlist 深夜歌单</code> 换行 <code>0,2,4</code> 换行 <code>:::</code></td></tr>
          <tr><td>文章里插视频</td><td><code>:::video 0</code> 说明文字 <code>:::</code>（数字是 videos.json 下标）</td></tr>
          <tr><td>本地预览</td><td><code>npm run dev</code></td></tr>
          <tr><td>发布</td><td><code>git add . &amp;&amp; git commit -m "post: xxx" &amp;&amp; git push</code></td></tr>
        </tbody>
      </table>

      <h3>小事记</h3>
      <ul class="timeline-list">
        <li><time>至今</time><span><b>仍在写</b> —— 不定期更新，不追热点，不作承诺。</span></li>
        <li><time>起步</time><span><b>搭好这座小站</b> —— 受够了各种平台的广告与改版，于是自己写一个。</span></li>
        <li><time>更早</time><span><b>在别处写了很多年</b> —— 那些文字散落在各处，慢慢搬回来。</span></li>
      </ul>

      <hr>
      <p style="color:var(--ink-3);font-size:.9rem">
        想联系我：<a href="mailto:3348228706@qq.com">3348228706@qq.com</a> ·
        <a href="https://qm.qq.com/q/3348228706" target="_blank" rel="noopener">QQ：3348228706</a> ·
        <a href="https://github.com/${esc(cfg.repo.owner)}" target="_blank" rel="noopener">GitHub</a> ·
        <a href="feed.xml">RSS</a><br>
        本站内容除特别注明外，均采用
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0 署名-非商业性使用-相同方式共享 4.0 国际许可协议</a>
        进行许可。
      </p>
    </div>
  </section>`;
  return tpl.page({ title: '关于', depth: 1, canonical: 'about.html', body, desc: '关于这里' });
}

function build404Page() {
  const body = `
  <section class="hero" style="padding-bottom:4rem">
    ${cfg.hero.starfield ? '<canvas id="starfield" aria-hidden="true"></canvas>' : ''}
    <div class="wrap hero-inner" style="text-align:center">
      <span class="hero-badge"><i></i>404</span>
      <h1 class="hero-title"><span class="line"><span>这一页飞走了</span></span></h1>
      <p class="hero-desc" style="margin-left:auto;margin-right:auto">
        也许文章换了地址，也许链接抄错了一个字母。不如回到首页，或者去归档里逛逛。
      </p>
      <div class="hero-actions" style="justify-content:center">
        <a class="btn btn-primary" href="index.html">回到首页</a>
        <a class="btn btn-ghost" href="archives.html">看看归档</a>
      </div>
    </div>
  </section>`;
  return tpl.page({ title: '页面走丢了', depth: 0, body, desc: '404 页面不存在' });
}

const svgComment = () => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/></svg>`;

function buildPostPage(p) {
  const body = `
  <section class="section article">
    <div class="wrap wrap-narrow">
      <nav class="breadcrumb"><a href="../index.html">首页</a> / <a href="../archives.html">归档</a> / ${esc(p.title)}</nav>
      <div id="article"></div>
      <section class="comments">
        <h2 class="comments-title">${svgComment()}留言</h2>
        <div class="giscus-box" id="giscus"></div>
      </section>
    </div>
  </section>`;
  const html = tpl.page({
    title: p.title, depth: 1, canonical: p.url,
    desc: p.excerpt,
    ogType: 'article',
    ogImage: p.cover ? 'https://' + cfg.repo.owner + '.github.io/' + cfg.repo.name + '/' + p.cover : '',
    attrs: `data-slug="${esc(p.slug)}"`,
    body
  });
  /* ★ 文章页也要 video.js，让 :::video 0 短代码可用 */
  const extras = pageExtras('video');
  return extras.extraScript
    ? html.replace('</body>', extras.extraScript + '\n</body>')
    : html;
}

/* ---------- 数据文件 ---------- */
function postsDataJS(posts) {
  const slim = posts.map(p => ({
    slug: p.slug, title: p.title, date: p.date, tags: p.tags, cover: p.cover,
    excerpt: p.excerpt, pinned: p.pinned, draft: p.draft, url: p.url,
    file: p.file, html: p.html, toc: p.toc, content: p.raw
  }));
  return `/* 自动生成，请勿手改。来源：posts/*.md —— 运行 npm run build 重新生成 */
window.POSTS = ${JSON.stringify(slim)};
`;
}
function siteDataJS() {
  return `/* 自动生成，请勿手改。来源：site.config.js —— 运行 npm run build 重新生成 */
window.SITE_CONFIG = ${JSON.stringify(cfg, null, 2)};
`;
}
function videosJS() {
  const p = path.join(ROOT, 'assets/js/videos.json');
  if (!exists(p)) return `window.VIDEOS = [];\n`;
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    const list = Array.isArray(parsed) ? parsed : (parsed.videos || parsed.list || []);
    return `/* 自动生成，来源 assets/js/videos.json */
window.VIDEOS = ${JSON.stringify(list)};
`;
  } catch (e) { warn('读取 videos.json 失败：' + e.message); return `window.VIDEOS = [];\n`; }
}
function photosJS() {
  const p = path.join(ROOT, 'assets/js/photos.json');
  if (!exists(p)) return `window.PHOTOS = [];\n`;
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    const list = Array.isArray(parsed) ? parsed : (parsed.photos || parsed.list || []);
    return `/* 自动生成，来源 assets/js/photos.json */
window.PHOTOS = ${JSON.stringify(list)};
`;
  } catch (e) { warn('读取 photos.json 失败：' + e.message); return `window.PHOTOS = [];\n`; }
}

function searchIndex(posts) {
  return JSON.stringify(posts.filter(p => !p.draft).map(p => ({
    title: p.title, url: p.url, date: p.date, tags: p.tags,
    excerpt: p.excerpt,
    content: p.raw.replace(/```[\s\S]*?```/g, '').replace(/[#>*_`~\-[\]()!]/g, ' ').replace(/\s+/g, ' ').slice(0, 1200)
  })), null, 0);
}
function rss(posts) {
  const site = cfg.siteUrl.replace(/\/$/, '');
  const items = posts.filter(p => !p.draft).slice(0, 30).map(p => `    <item>
      <title>${esc(p.title)}</title>
      <link>${site}/${p.url}</link>
      <guid isPermaLink="true">${site}/${p.url}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      ${p.tags.map(t => `<category>${esc(t)}</category>`).join('')}
      <description><![CDATA[${p.excerpt}]]></description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${esc(cfg.title)}</title>
    <link>${site}/</link>
    <description>${esc(cfg.description)}</description>
    <language>${cfg.lang}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
function sitemap(posts) {
  const site = cfg.siteUrl.replace(/\/$/, '');
  const pages = ['index.html', 'archives.html', 'tags.html', 'music.html',
    'video.html', 'gallery.html', 'tools.html', 'about.html']
    .map(u => `  <url><loc>${site}/${u}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
  const ps = posts.filter(p => !p.draft).map(p =>
    `  <url><loc>${site}/${p.url}</loc><lastmod>${new Date(p.updated || p.date).toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.concat(ps).join('\n')}
</urlset>
`;
}
function robots() {
  const site = cfg.siteUrl.replace(/\/$/, '');
  return `User-agent: *
Allow: /
Sitemap: ${site}/sitemap.xml
`;
}

/* ---------- 本地预览服务器（零依赖） ---------- */
function serve(dir, port) {
  const http = require('http');
  const MIME = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.xml': 'application/xml; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2',
    '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
    '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
  };
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    let file = path.join(dir, p);
    if (!file.startsWith(dir)) { res.writeHead(403).end('forbidden'); return; }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) {
        const alt = file + '.html';
        if (fs.existsSync(alt)) file = alt;
        else {
          res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
          res.end(fs.readFileSync(path.join(dir, '404.html'), 'utf8')); return;
        }
      }
      res.writeHead(200, {
        'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'cache-control': 'no-cache'
      });
      fs.createReadStream(file).pipe(res);
    });
  }).listen(port, () => ok(`本地预览已启动 → \x1b[4mhttp://localhost:${port}\x1b[0m  (Ctrl+C 退出)`));
}

/* ---------- 主流程 ---------- */
async function main() {
  const t0 = Date.now();
  console.log('\n  \x1b[35m✦\x1b[0m 正在构建 \x1b[1m' + cfg.title + '\x1b[0m …\n');

  if (fs.existsSync(OUT)) await fsp.rm(OUT, { recursive: true });
  await fsp.mkdir(OUT, { recursive: true });

  /* 站点公告：announce.json 覆盖 hero.greeting */
  const announcePath = path.join(ROOT, 'announce.json');
  if (fs.existsSync(announcePath)) {
    try {
      const anno = JSON.parse(fs.readFileSync(announcePath, 'utf8'));
      if (anno && anno.pin !== false && (anno.title || anno.content)) {
        cfg.hero.greeting = [anno.title, anno.content].filter(Boolean).join('　');
        log('已加载站点公告 →', cfg.hero.greeting);
      }
    } catch (e) {
      warn('读取 announce.json 失败：' + e.message);
    }
  }

  // 1. 静态资源
  const n1 = await copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
  ok(`资源复制完成：${n1} 个文件（assets/）`);

  // 2. 文章
  const posts = await loadPosts();
  const pub = posts.filter(p => !p.draft);
  ok(`解析文章：${pub.length} 篇发布，${posts.length - pub.length} 篇草稿`);
  posts.filter(p => p.draft).forEach(p => warn(`草稿跳过：${p.file}`));

  // 3. 页面
  await write(path.join(OUT, 'index.html'), buildHomePage(posts));
  await write(path.join(OUT, 'archives.html'), buildArchivesPage());
  await write(path.join(OUT, 'tags.html'), buildTagsPage());
  await write(path.join(OUT, 'music.html'), buildMusicPage());
  await write(path.join(OUT, 'video.html'), buildVideoPage());
  await write(path.join(OUT, 'gallery.html'), buildGalleryPage());
  await write(path.join(OUT, 'tools.html'), buildToolsPage());
  await write(path.join(OUT, 'about.html'), buildAboutPage());
  await write(path.join(OUT, '404.html'), build404Page());
  ok('生成页面：首页 / 归档 / 标签 / 音乐 / 视频 / 相册 / 工具 / 关于 / 404');

  for (const p of pub) {
    await write(path.join(OUT, 'post', p.slug + '.html'), buildPostPage(p));
  }
  ok(`生成文章页：${pub.length} 个（post/*.html）`);

  // 4. 数据与订阅
  await write(path.join(OUT, 'assets/js/posts-data.js'), postsDataJS(posts));
  await write(path.join(OUT, 'assets/js/site-data.js'), siteDataJS());
  await write(path.join(OUT, 'assets/js/photos-data.js'), photosJS());
  await write(path.join(OUT, 'assets/js/videos-data.js'), videosJS());
  await write(path.join(OUT, 'search-index.json'), searchIndex(posts));
  await write(path.join(OUT, 'feed.xml'), rss(posts));
  await write(path.join(OUT, 'sitemap.xml'), sitemap(posts));
  await write(path.join(OUT, 'robots.txt'), robots());
  ok('生成数据：posts-data / site-data / photos-data / videos-data / search-index / feed.xml / sitemap.xml / robots.txt');

  // 5. posts/ 为空时给个提示
  if (!pub.length) warn('posts/ 里还没有文章，首页会是空的。去 posts/ 建一个 .md 试试。');

  console.log(`\n  \x1b[32m✓ 构建完成\x1b[0m  ${((Date.now() - t0) / 1000).toFixed(2)}s  →  \x1b[1mdist/\x1b[0m\n`);

  if (process.argv.includes('--serve')) serve(OUT, Number(process.env.PORT) || 4321);
}

main().catch(e => {
  console.error('\n  \x1b[31m✗ 构建失败\x1b[0m', e && e.stack ? e.stack : e, '\n');
  process.exit(1);
});
