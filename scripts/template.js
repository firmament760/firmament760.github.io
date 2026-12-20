/* 生成各 HTML 页面的模板函数（构建期使用，Node 环境） */
const cfg = require('../site.config.js');

const ICONS = (depth) => `
<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">
  <symbol id="i-search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4.3-4.3"/></symbol>
  <symbol id="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/></symbol>
  <symbol id="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></symbol>
  <symbol id="i-arrow-up" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5"/><path d="m5.5 11.5 6.5-6.5 6.5 6.5"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></symbol>
  <symbol id="i-video" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="13" height="13" rx="2.5"/><path d="m15.5 10 5-2.6v8.9l-5-2.6z"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.87l11-6.8a1 1 0 0 0 0-1.74l-11-6.8A1 1 0 0 0 8 5.2Z"/></symbol>
  <symbol id="i-film" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/></symbol>
</svg>`;

/**
 * @param {object} o
 * @param {string} o.title       页面标题
 * @param {string} o.desc       meta description
 * @param {string} o.body       主体 HTML
 * @param {number} o.depth      相对根目录层级（0 = 根目录）
 * @param {string} o.attrs      body 额外属性（如 data-slug）
 * @param {string} o.extraHead  额外 head 内容
 * @param {string} o.extraScript 额外脚本（输出到 </body> 前，不会被剥掉）
 */
function page(o) {
  const d = o.depth || 0;
  const base = d === 0 ? '' : '../'.repeat(d);
  const title = o.title ? `${o.title} · ${cfg.title}` : `${cfg.title} · ${cfg.subtitle}`;
  const desc = o.desc || cfg.description;
  const url = o.canonical ? base + o.canonical : '';

  /* ★ 把 body 里内联写的 <script> 抽出来，统一放到 </body> 前 */
  const rawBody = o.body || '';
  const inlineScripts = rawBody.match(/<script\b[\s\S]*?<\/script>/g) || [];
  const cleanBody = inlineScripts.length
    ? rawBody.replace(/<script\b[\s\S]*?<\/script>/g, '')
    : rawBody;
  const extraScript = [inlineScripts.join('\n'), o.extraScript || ''].filter(Boolean).join('\n');

  return `<!DOCTYPE html>
<html lang="${cfg.lang}" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#faf8f4">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="keywords" content="${cfg.keywords}">
<meta name="author" content="${cfg.author}">
${url ? `<link rel="canonical" href="${url}">` : ''}
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${cfg.title}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
${o.ogImage ? `<meta property="og:image" content="${o.ogImage}">` : ''}
<link rel="icon" href="${base}assets/img/avatar.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${cfg.title} RSS" href="${base}feed.xml">
<link rel="stylesheet" href="${base}assets/css/style.css">
<link rel="stylesheet" href="${base}assets/css/highlight-theme.css">
<link rel="preload" href="${base}assets/js/site-data.js" as="script">
</head>
<body${o.attrs ? ' ' + o.attrs : ''} data-level="${d}">
<a class="skip-link" href="#main" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden"></a>

<!-- ===== 顶部导航 ===== -->
<header class="header" id="header">
  <div class="wrap header-inner">
    <a class="brand" href="${base}index.html" aria-label="${cfg.title} 首页">
      <span class="brand-logo">${cfg.title.slice(0, 1)}</span>
      <span class="brand-text">
        <span class="brand-name" data-site-title>${cfg.title}</span>
        <span class="brand-sub">${cfg.subtitle}</span>
      </span>
    </a>
    <nav class="nav" id="nav" aria-label="主导航"><!-- core.js 注入 --></nav>
    <div class="header-actions">
      <button class="icon-btn" id="searchToggle" aria-label="搜索" title="搜索 (Ctrl+K)">
        <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-search"></use></svg>
      </button>
      <button class="icon-btn" id="themeToggle" aria-label="切换主题"></button>
      <div id="socialLinks" style="display:flex;gap:.35rem"><!-- core.js 注入 --></div>
    </div>
  </div>
</header>

<!-- ===== 搜索面板 ===== -->
<div class="search-panel" id="searchPanel" role="dialog" aria-modal="true" aria-label="站内搜索">
  <div class="search-box">
    <div class="search-field">
      <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-search"></use></svg>
      <input id="searchInput" type="search" placeholder="搜索文章标题、标签、正文…" autocomplete="off" aria-label="搜索关键词">
      <span class="search-kbd">ESC</span>
      <button class="icon-btn search-close" aria-label="关闭">
        <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-close"></use></svg>
      </button>
    </div>
    <div class="search-results" id="searchResults"></div>
  </div>
</div>

<div class="read-bar" id="readBar" aria-hidden="true"></div>

<main id="main">
${cleanBody}
</main>

<!-- ===== 页脚 ===== -->
<footer class="footer">
  <div class="wrap footer-inner">
    <div class="footer-brand" id="footerBrand">${cfg.title}</div>
    <div class="footer-note" id="footerNote">${cfg.footer.note}</div>
    <div class="footer-links" id="footerLinks"></div>
    <div class="footer-links">
      <a href="${base}index.html">首页</a>
      <a href="${base}archives.html">归档</a>
      <a href="${base}tags.html">标签</a>
      <a href="${base}music.html">音乐</a>
      <a href="${base}video.html">视频</a>
      <a href="${base}gallery.html">相册</a>
      <a href="${base}tools.html">工具</a>
      <a href="${base}about.html">关于</a>
    </div>
  </div>
</footer>

<button class="to-top" id="toTop" aria-label="回到顶部">
  <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-arrow-up"></use></svg>
</button>

<script>window.SITE_BASE=${JSON.stringify(base)};</script>
<script src="${base}assets/js/site-data.js"></script>
<script src="${base}assets/js/posts-data.js"></script>
<script src="${base}assets/js/photos-data.js"></script>
<script src="${base}assets/js/videos-data.js"></script>
<script src="${base}assets/js/marked.min.js"></script>
<script src="${base}assets/js/highlight.min.js"></script>
<script src="${base}assets/js/core.js"></script>
<script src="${base}assets/js/app.js"></script>
${o.extraHead || ''}
${extraScript}
</body>
</html>
`;
}

/* ---------- 复用片段 ---------- */
const hero = (base, o) => `
<section class="hero">
  ${cfg.hero.starfield ? '<canvas id="starfield" aria-hidden="true"></canvas>' : ''}
  <div class="wrap hero-inner">
    <span class="hero-badge"><i></i>${o.badge || cfg.hero.greeting}</span>
    <h1 class="hero-title">
      ${(o.lines || cfg.hero.titleLines).map(l => `<span class="line"><span>${l}</span></span>`).join('')}
    </h1>
    <p class="hero-desc">${o.desc || cfg.hero.desc}</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="${base}${o.primaryHref || 'index.html#latest'}">
        <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-book"></use></svg>${o.primary || '开始阅读'}
      </a>
      <a class="btn btn-ghost" href="${base}${o.ghostHref || 'archives.html'}">
        <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-archive"></use></svg>${o.ghost || '翻翻归档'}
      </a>
      <a class="btn btn-ghost" href="${base}music.html">
        <svg aria-hidden="true"><use href="${base}assets/icons/sprite.svg#i-music"></use></svg>听首歌
      </a>
    </div>
    <div class="hero-stats">
      <div><b class="stat-num" id="statPosts">—</b><span class="stat-label">篇 文章</span></div>
      <div><b class="stat-num" id="statTags">—</b><span class="stat-label">个 标签</span></div>
      <div><b class="stat-num" id="statWords">—</b><span class="stat-label">万 字</span></div>
      <div><b class="stat-num" id="statDays">—</b><span class="stat-label">天 记录</span></div>
    </div>
  </div>
</section>`;

const pageHead = (base, o) => `
<section class="section" style="padding-bottom:0">
  <div class="wrap">
    <nav class="breadcrumb"><a href="${base}index.html">首页</a> / ${o.crumb}</nav>
    <h1 class="page-title">${o.title}</h1>
    ${o.desc ? `<p class="page-desc">${o.desc}</p>` : ''}
  </div>
</section>`;

module.exports = { page, hero, pageHead, cfg, ICONS };
