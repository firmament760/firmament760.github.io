/* =========================================================
 *  app.js —— 列表页 / 列表页 / 文章页渲染
 *  数据来源：构建产物 assets/js/posts-data.js（window.POSTS）
 *  支持：分页、标签筛选、归档时间线、TOC、音乐卡片、giscus 评论、上下篇、灯箱
 *        实用工具（工具本体在 assets/js/tools/*.js，本文件只做按需加载器）★
 * ========================================================= */
(function () {
  'use strict';
  const $ = window.BLOG.$, $$ = window.BLOG.$$, esc = window.BLOG.esc,
    svg = window.BLOG.svg, fmtDate = window.BLOG.fmtDate, base = window.BLOG.base;

  /* ★ 外链曲判定：优先用 core.js 的统一实现，取不到时本地兜底（保证单独加载也不炸） */
  const AUDIO_EXT_RE = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|webm)$/i;
  const isExt = window.BLOG.isExtTrack || function (t) {
    if (!t || t.external === false) return false;
    if (t.external === true) return true;
    const u = t.url || t.src || '';
    return /^https?:/i.test(u) && !AUDIO_EXT_RE.test(u.split(/[?#]/)[0]);
  };
  const platOf = window.BLOG.platName || function (t) {
    const u = String((t && (t.url || t.src)) || '');
    if (/y\.qq\.com|qqmusic/i.test(u)) return 'QQ音乐';
    if (/music\.163\.com/i.test(u)) return '网易云';
    if (/bilibili\.com|b23\.tv/i.test(u)) return 'B站';
    if (/open\.spotify\.com/i.test(u)) return 'Spotify';
    if (/kugou\.com/i.test(u)) return '酷狗';
    if (/kuwo\.cn/i.test(u)) return '酷我';
    return '站外';
  };

  const ALL = (window.POSTS || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  const cfg = () => window.BLOG.config || {};
  const coverOf = (p) => p.cover ? base + p.cover : base + 'assets/img/cover-default.svg';
  const urlOf = (p) => base + p.url;
  const wordCount = (p) => (p.content || '').replace(/\s/g, '').length;
  const readTime = (p) => Math.max(1, Math.round(wordCount(p) / 400));

  /* ---------- 卡片（网格） ---------- */
  function card(p, i) {
    return `
    <article class="card post-card hover-lift reveal" data-delay="${(i % 4) * 70}">
      <div class="post-cover">
        ${p.pinned ? '<span class="cover-badge">置顶</span>' : ''}
        <img src="${coverOf(p)}" alt="${esc(p.title)}" loading="lazy" decoding="async">
      </div>
      <div class="post-body">
        <h3 class="post-title"><a href="${urlOf(p)}">${esc(p.title)}</a></h3>
        <p class="post-excerpt">${esc(p.excerpt || '')}</p>
        <div class="post-meta">
          <span>${svg('i-calendar')}${esc(fmtDate(p.date))}</span>
          ${cfg().display.showReadingTime !== false ? `<span>${svg('i-clock')}${readTime(p)} 分钟</span>` : ''}
          ${(p.tags || []).slice(0, 2).map(t => `<a class="tag-chip" href="${base}tags.html#${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
        </div>
      </div>
    </article>`;
  }

  /* ---------- 行（列表） ---------- */
  function row(p) {
    const d = new Date(p.date);
    return `
    <article class="post-row reveal">
      <div class="post-row-date"><b>${String(d.getDate()).padStart(2, '0')}</b>${esc(fmtDate(p.date, 'YYYY / MM'))}</div>
      <div>
        <h3 class="post-row-title"><a href="${urlOf(p)}">${esc(p.title)}</a></h3>
        <p class="post-row-ex">${esc(p.excerpt || '')}</p>
        <div class="post-meta">
          <span>${svg('i-clock')}${readTime(p)} 分钟</span>
          ${(p.tags || []).map(t => `<a class="tag-chip" href="${base}tags.html#${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
        </div>
      </div>
    </article>`;
  }

  /* =========================================================
   *  首页
   * ========================================================= */
  function renderHome() {
    const grid = $('#postGrid'); if (!grid) return;
    let posts = ALL.filter(p => !p.draft);
    const pinned = posts.filter(p => p.pinned);
    const rest = posts.filter(p => !p.pinned);
    // 置顶顶上去，其余按时间
    posts = pinned.concat(rest);

    const tagBar = $('#homeTagFilter');
    let activeTag = (location.hash || '').replace('#', '');
    const per = (cfg().display && cfg().display.perPage) || 8;
    let page = 1;

    const tags = [...new Set(posts.flatMap(p => p.tags || []))];
    if (tagBar) {
      tagBar.innerHTML = `<button class="filter-btn is-active" data-tag="">全部</button>` +
        tags.map(t => `<button class="filter-btn" data-tag="${esc(t)}">${esc(t)}</button>`).join('');
      tagBar.addEventListener('click', (e) => {
        const b = e.target.closest('.filter-btn'); if (!b) return;
        $$('.filter-btn', tagBar).forEach(x => x.classList.remove('is-active'));
        b.classList.add('is-active'); activeTag = b.dataset.tag; page = 1; draw();
      });
    }

    function draw() {
      const list = activeTag ? posts.filter(p => (p.tags || []).includes(activeTag)) : posts;
      const pages = Math.max(1, Math.ceil(list.length / per));
      page = Math.min(page, pages);
      const slice = list.slice((page - 1) * per, page * per);
      grid.innerHTML = slice.length
        ? slice.map((p, i) => card(p, i)).join('')
        : `<div class="empty-state" style="grid-column:1/-1">
             <div class="big">这里还很安静</div>
             <div>还没有「${esc(activeTag)}」相关的文章，去写第一篇吧 ✍️</div>
           </div>`;
      pager(list.length, pages);
      window.BLOG.initReveal && window.BLOG.initReveal();
    }

    function pager(total, pages) {
      const el = $('#pager'); if (!el) return;
      if (pages <= 1) { el.innerHTML = ''; return; }
      let html = `<button class="pager-btn" data-p="${page - 1}" ${page === 1 ? 'disabled' : ''}>‹</button>`;
      for (let i = 1; i <= pages; i++) {
        if (pages > 7 && i > 2 && i < pages - 1 && Math.abs(i - page) > 1) {
          if (i === 3 || i === pages - 2) html += `<span style="color:var(--ink-3);padding:0 .3rem">…</span>`;
          continue;
        }
        html += `<button class="pager-btn${i === page ? ' is-active' : ''}" data-p="${i}">${i}</button>`;
      }
      html += `<button class="pager-btn" data-p="${page + 1}" ${page === pages ? 'disabled' : ''}>›</button>`;
      el.innerHTML = html;
      el.onclick = (e) => {
        const b = e.target.closest('.pager-btn'); if (!b || b.disabled) return;
        page = Number(b.dataset.p); draw();
        window.scrollTo({ top: grid.offsetTop - 110, behavior: 'smooth' });
      };
    }

    draw();
    // 统计
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('#statPosts', posts.length);
    set('#statTags', tags.length);
    set('#statDays', Math.max(1, Math.ceil((Date.now() - new Date(posts[posts.length - 1] || Date.now()).getTime()) / 864e5)));
    set('#statWords', (posts.reduce((s, p) => s + wordCount(p), 0) / 10000).toFixed(1));
  }

  /* =========================================================
   *  归档
   * ========================================================= */
  function renderArchives() {
    const box = $('#archiveList'); if (!box) return;
    const posts = ALL.filter(p => !p.draft);
    const byYear = {};
    posts.forEach(p => {
      const y = new Date(p.date).getFullYear();
      (byYear[y] = byYear[y] || []).push(p);
    });
    const years = Object.keys(byYear).sort((a, b) => b - a);
    if (!years.length) { box.innerHTML = empty('还没有归档'); return; }
    box.innerHTML = years.map(y => `
      <section>
        <h2 class="tl-year">${y}<span style="font-size:.8rem;color:var(--ink-3);font-family:var(--font-sans);margin-left:.6rem">${byYear[y].length} 篇</span></h2>
        <div class="post-list">${byYear[y].map(row).join('')}</div>
      </section>`).join('');
    const c = $('#archiveCount'); if (c) c.textContent = posts.length;
    window.BLOG.initReveal && window.BLOG.initReveal();
  }

  /* =========================================================
   *  标签
   * ========================================================= */
  function renderTags() {
    const cloud = $('#tagCloud'); if (!cloud) return;
    const posts = ALL.filter(p => !p.draft);
    const map = {};
    posts.forEach(p => (p.tags || []).forEach(t => (map[t] = map[t] || []).push(p)));
    const entries = Object.entries(map).sort((a, b) => b[1].length - a[1].length);
    if (!entries.length) { cloud.innerHTML = empty('还没有标签'); return; }
    cloud.innerHTML = entries.map(([t, list]) =>
      `<a href="#${encodeURIComponent(t)}" data-t="${esc(t)}">${esc(t)}<em>${list.length}</em></a>`).join('');

    const panel = $('#tagPanel');
    const show = (t) => {
      const list = map[t] || [];
      panel.innerHTML = `
        <div class="section-head">
          <h2 class="section-title">${esc(t)} · ${list.length} 篇</h2>
          <p class="section-sub">标签检索</p>
        </div>
        <div class="post-list">${list.map(row).join('')}</div>`;
      window.BLOG.initReveal && window.BLOG.initReveal();
    };
    cloud.addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a) return;
      e.preventDefault();
      $$('a', cloud).forEach(x => x.style.background = '');
      a.style.background = 'var(--accent)'; a.style.color = '#fff';
      show(a.dataset.t);
    });
    const init = decodeURIComponent((location.hash || '').replace('#', ''));
    if (init && map[init]) { show(init); const a = $(`a[data-t="${CSS.escape(init)}"]`, cloud); if (a) { a.style.background = 'var(--accent)'; a.style.color = '#fff'; a.scrollIntoView({ block: 'center' }); } }
    else show(entries[0][0]);
  }

  /* =========================================================
   *  文章页
   * ========================================================= */
  function renderPost() {
    const host = $('#article'); if (!host) return;
    const slug = document.body.dataset.slug;
    const p = ALL.find(x => x.slug === slug || x.url.split('/').pop() === slug + '.html');
    if (!p) {
      host.innerHTML = `<div class="empty-state"><div class="big">这篇文章走丢了</div>
        <div>可能是文件名对不上，<a href="${base}index.html">回到首页</a>看看别的？</div></div>`;
      return;
    }
    document.title = p.title + ' · ' + (cfg().title || '');
    const meta = $('meta[name="description"]'); if (meta && p.excerpt) meta.setAttribute('content', p.excerpt);

    host.innerHTML = `
      <header class="article-header">
        <div class="article-meta">
          <span>${svg('i-calendar')}${esc(fmtDate(p.date))}</span>
          ${cfg().display.showReadingTime !== false ? `<span>${svg('i-clock')}${readTime(p)} 分钟阅读</span>` : ''}
          <span>${svg('i-feather')}${wordCount(p)} 字</span>
          ${(p.tags || []).map(t => `<a class="tag-chip" href="${base}tags.html#${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
        </div>
        <h1 class="article-title" style="margin-top:.9rem">${esc(p.title)}</h1>
      </header>
      <div class="article-cover"><img src="${coverOf(p)}" alt="${esc(p.title)}"></div>
      ${p.toc && p.toc.length ? `<nav class="toc"><p class="toc-title">目录</p><ol>${p.toc.map(t =>
        `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></nav>` : ''}
      <div class="prose" id="prose">${p.html}</div>
      <footer class="article-foot">
        <div class="article-tags">${(p.tags || []).map(t =>
          `<a class="tag-chip" href="${base}tags.html#${encodeURIComponent(t)}"># ${esc(t)}</a>`).join('')}</div>
        ${cfg().repo && cfg().repo.owner ? `
          <a class="edit-link" target="_blank" rel="noopener"
             href="https://github.com/${esc(cfg().repo.owner)}/${esc(cfg().repo.name)}/edit/${esc(cfg().repo.branch || 'main')}/${esc(cfg().repo.postsPath || 'posts')}/${encodeURIComponent(p.file)}">
             ${svg('i-edit')}在 GitHub 上修改这篇文章</a>` : ''}
      </footer>
      <nav class="post-nav" id="postNav"></nav>`;

    // 上下篇
    const idx = ALL.indexOf(p);
    const prev = ALL[idx + 1], next = ALL[idx - 1];
    const nav = $('#postNav');
    nav.innerHTML =
      (prev ? `<a href="${urlOf(prev)}"><div class="dir">← 更早一篇</div><div class="ttl">${esc(prev.title)}</div></a>` : '<span></span>') +
      (next ? `<a class="next" href="${urlOf(next)}"><div class="dir">更新一篇 →</div><div class="ttl">${esc(next.title)}</div></a>` : '<span></span>');

    /* 音乐短代码点击（文章内嵌卡片）
     * ★ 外链曲：不进播放器，直接跳平台 */
    $$('.music-embed, [data-music-card]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('audio')) return;
        if (e.target.closest('a')) return;              /* ★ 外链跳转按钮自己处理 */
        const i = Number(el.dataset.track || 0);
        const m = window.Player && window.Player.list && window.Player.list[i];
        if (m && isExt(m)) {                            /* ★ 外链曲 → 新标签打开 */
          const u = m.url || m.src || '';
          if (u) window.open(u, '_blank', 'noopener');
          return;
        }
        if (window.Player) {
          if (window.Player.cur === i) window.Player.toggle(); else window.Player.play(i);
        }
      });
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); el.click();
      });
    });
    // 文章内链接站外打开
    $$('#prose a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
    // 图片懒加载 + 优雅降级
    $$('#prose img').forEach(img => { img.loading = 'lazy'; img.addEventListener('error', () => { img.style.opacity = '.35'; }); });

    // TOC 高亮
    if (p.toc && p.toc.length && 'IntersectionObserver' in window) {
      const links = $$('.toc a');
      const map = {};
      links.forEach(a => { map[a.getAttribute('href').slice(1)] = a; });
      const io = new IntersectionObserver((es) => {
        es.forEach(e => { if (e.isIntersecting) { links.forEach(a => a.classList.remove('is-active')); const a = map[e.target.id]; if (a) a.classList.add('is-active'); } });
      }, { rootMargin: '-80px 0px -70% 0px' });
      p.toc.forEach(t => { const el = document.getElementById(t.id); if (el) io.observe(el); });
    }
  }

  /* ---------- giscus 评论 ---------- */
  function renderComments() {
    const box = $('#giscus'); if (!box) return;
    const c = (cfg().comments || {});
    if (!c.enabled || !c.repo || c.repo.indexOf('yourname') === 0) {
      box.innerHTML = `<div class="comments-tip">
        <b style="font-family:var(--font-serif)">评论区还没接通</b><br>
        本站评论用的是 <b>giscus</b>——它把评论存进 GitHub Discussions，纯静态、无后端、无广告、数据完全归你。<br>
        接通只要三步：<br>
        ① 仓库 <code>Settings → General → Features → Discussions</code> 打勾<br>
        ② 装一下 <code>github.com/apps/giscus</code>（只授权本仓库）<br>
        ③ 打开 <code>giscus.app/zh-CN</code> 填好仓库，把拿到的 <code>repo / repoId / category / categoryId</code> 填进
        <code>site.config.js</code> 的 <code>comments</code>，并把 <code>enabled</code> 改为 <code>true</code>，然后 <code>npm run build</code>。<br>
        <span style="color:var(--ink-3)">改配置前评论区块会一直显示这段提示，不会报错。</span>
      </div>`;
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.async = true; s.crossOrigin = 'anonymous';
    s.setAttribute('data-repo', c.repo);
    s.setAttribute('data-repo-id', c.repoId);
    s.setAttribute('data-category', c.category || 'Announcements');
    s.setAttribute('data-category-id', c.categoryId);
    s.setAttribute('data-mapping', c.mapping || 'pathname');
    s.setAttribute('data-reactions-enabled', c.reactionsEnabled || '1');
    s.setAttribute('data-emit-metadata', c.emitMetadata || '0');
    s.setAttribute('data-input-position', c.inputPosition || 'bottom');
    s.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark_dimmed' : 'light');
    s.setAttribute('data-lang', c.lang || 'zh-CN');
    box.innerHTML = '';
    box.appendChild(s);
    // 跟随博客主题切换
    document.addEventListener('themechange', (e) => {
      const f = document.querySelector('iframe.giscus-frame');
      if (f) f.contentWindow.postMessage({
        giscus: { setConfig: { theme: e.detail === 'dark' ? 'dark_dimmed' : 'light' } }
      }, 'https://giscus.app');
    });
  }

  /* =========================================================
   *  音乐页 ★ 支持「本地曲 + 外链曲」两种卡片
   * ========================================================= */
  function renderMusicPage() {
    const box = $('#musicList'); if (!box) return;
    const list = (window.Player && window.Player.list && window.Player.list.length)
      ? window.Player.list
      : (window.__PLAYLIST_TRACKS__ || []);

    if (!list.length) {
      box.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <div class="big">歌单还是空的</div>
        <div>把 mp3 放进 <code>assets/music/</code>，再在 <code>assets/js/playlist.json</code> 的
        <code>tracks</code> 里登记一首，刷新就有了。</div>
      </div>`;
    } else {
      box.innerHTML = list.map((m, i) => {
        const ext = isExt(m);
        const plat = ext ? esc(platOf(m)) : '';
        return `
        <article class="card music-card hover-lift reveal${ext ? ' is-ext' : ''}" data-music-card data-track="${i}"
                 tabindex="0" role="button"${ext ? ' data-ext="1"' : ''}
                 aria-label="${ext ? '在' + plat + '收听 ' : '播放 '}${esc(m.title)}">
          <img class="music-cover" src="${m.cover}" alt="${esc(m.title)}" data-music-cover>
          <div style="min-width:0">
            <h3 class="music-title" data-music-title>${esc(m.title)}</h3>
            <p class="music-artist" data-music-artist>${esc(m.artist)}${ext ? ' · ' + plat : ''}</p>
            ${m.note ? `<p class="music-note">${esc(m.note)}</p>` : ''}
          </div>
          <div class="music-state" style="margin-left:auto;color:var(--accent);display:flex">
            ${ext
              ? `<span class="music-plat" title="${plat}">↗ 站外收听</span>`
              : svg('i-play')}
          </div>
        </article>`;
      }).join('');

      box.addEventListener('click', (e) => {
        const el = e.target.closest('[data-music-card]'); if (!el || !window.Player) return;
        const i = Number(el.dataset.track);
        const m = window.Player.list[i];
        /* ★ 外链曲：跳平台，不动播放器 */
        if (m && isExt(m)) {
          const u = m.url || m.src || '';
          if (u) window.open(u, '_blank', 'noopener');
          return;
        }
        window.Player.cur === i ? window.Player.toggle() : window.Player.play(i);
      });
      box.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target.closest('[data-music-card]'); if (!el) return;
        e.preventDefault(); el.click();
      });
      window.BLOG.initReveal();
    }

    const tip = $('#musicTip'); if (!tip) return;
    /* ★ 统计口径：外链曲也算歌，不能只看 src */
    const total = list.length;
    const extN = list.filter(isExt).length;
    const locN = total - extN;
    const noAudio = total > 0 && locN === 0;
    if (!total) {
      tip.innerHTML = `<b>三步放上你的歌</b><br>
        ① 把 <code>xxx.mp3</code> 拷进 <code>assets/music/</code><br>
        ② 在 <code>assets/js/playlist.json</code> 的 <code>tracks</code> 里加一条，<code>src</code> 写
        <code>"assets/music/xxx.mp3"</code>（也可以直接填外链）<br>
        ③ <code>npm run build</code> 推送，完事。<br>
        <span style="color:var(--ink-3)">文章正文里想插歌，用 <code>:::music 0</code> … <code>:::</code>
        （数字是 tracks 下标，从 0 开始；外链曲也占一个下标）。</span>`;
    } else if (noAudio) {
      tip.innerHTML = `<b>现在是「外链歌单」</b><br>
        这 ${total} 首都是站外链接（QQ音乐 / 网易云等），点卡片会跳到平台收听，本站不存音频。
        想变成站内播放，把 <code>playlist.json</code> 里对应的 <code>url</code> 换成 <code>src: "assets/music/xxx.mp3"</code>。<br>
        <span style="color:var(--ink-3)">两种模式可以混着放：本地曲走播放器，外链曲跳平台。</span>`;
    } else {
      tip.innerHTML = `<b>小提示</b><br>
        共 <b>${total}</b> 首${extN ? `（其中 ${extN} 首站外链接 ↗）` : ''}。
        底部播放器的模式按钮可以在「顺序 / 随机 / 单曲循环」之间切，音量和模式都存在你浏览器本地，不上传任何地方。
        翻页、换文章，播放都不会中断。<br>
        <span style="color:var(--ink-3)">站外链接曲目点卡片直接跳平台，不进播放器；想再加歌：往
        <code>assets/js/playlist.json</code> 的 <code>tracks</code> 里追加一条即可。</span>`;
    }
  }

  /* ---------- 相册 ---------- */
  function renderGallery() {
    const g = $('#gallery'); if (!g) return;
    const photos = (window.PHOTOS || []).map((ph, i) => ({
      src: base + String(ph.src || '').replace(/^\.?\//, ''),
      cap: ph.cap || '',
      alt: ph.alt || ph.cap || '照片 ' + (i + 1)
    }));
    if (!photos.length) { g.innerHTML = empty('相册还是空的'); return; }
    g.innerHTML = photos.map(p => `
      <figure class="gallery-item reveal">
        <img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" decoding="async">
        ${p.cap ? `<figcaption>${esc(p.cap)}</figcaption>` : ''}
      </figure>`).join('');
    window.BLOG.initReveal && window.BLOG.initReveal();
  }

  /* =========================================================
   *  ★★★ 新增：实用工具页（只做方块列表 + 按需加载，工具本体在 assets/js/tools/*.js）
   *  工具文件约定：window.TOOLS['id'] = { title, render(root) }
   * ========================================================= */
  function renderToolsPage() {
    const grid = $('#toolsGrid'); if (!grid) return;
    const manifest = (window.TOOLS_MANIFEST && window.TOOLS_MANIFEST.tools) || [];
    const toolsDir = (cfg().toolsDir || 'assets/js/tools/');
    const cache = {};

    /* 列表视图：一个小方块一个工具 */
    function listView() {
      if (!manifest.length) { grid.innerHTML = empty('还没有登记工具'); return; }
      grid.innerHTML = manifest.map((t, i) => `
        <article class="card tool-card hover-lift reveal" data-tool="${esc(t.id)}" data-delay="${(i % 4) * 70}"
                 tabindex="0" role="button" aria-label="打开${esc(t.name || t.id)}">
          <div class="tool-icon">${svg(t.icon || 'i-code')}</div>
          <h3 class="tool-name">${esc(t.name || t.id)}</h3>
          <p class="tool-desc">${esc(t.desc || '')}</p>
          <span class="tool-open">打开 →</span>
        </article>`).join('');
      window.BLOG.initReveal && window.BLOG.initReveal();
    }

    /* 详情视图：点开才加载对应 js */
    function openView(id) {
      const t = manifest.find(x => x.id === id); if (!t) return;
      grid.innerHTML = `
        <div class="card tool-panel reveal">
          <div class="tool-panel-head">
            <button class="tool-back" type="button" id="toolBack">← 返回工具列表</button>
            <h2 class="tool-panel-title">${svg(t.icon || 'i-code')}${esc(t.name || t.id)}</h2>
          </div>
          <p class="tool-panel-desc">${esc(t.desc || '')}</p>
          <div class="tool-panel-body" id="toolBody"><p class="tool-tip">加载中…</p></div>
          <p class="tool-panel-foot">全程在浏览器本地运行，不上传、不记录、不联网。</p>
        </div>`;
      window.BLOG.initReveal && window.BLOG.initReveal();
      const body = grid.querySelector('#toolBody');
      grid.querySelector('#toolBack').addEventListener('click', () => {
        listView(); history.replaceState(null, '', 'tools.html');
      });

      const boot = () => {
        const mod = window.TOOLS && window.TOOLS[id];
        if (!mod || typeof mod.render !== 'function') {
          body.innerHTML = '<p class="tool-tip">❌ 工具没导出 render()：' + esc(t.file) + '</p>'; return;
        }
        try { body.innerHTML = ''; mod.render(body); }
        catch (err) { body.innerHTML = '<p class="tool-tip">❌ 工具运行出错：' + esc(err.message || err) + '</p>'; }
      };
      if (cache[id]) return boot();
      if (window.TOOLS && window.TOOLS[id]) { cache[id] = 1; return boot(); }
      const s = document.createElement('script');
      s.src = base + toolsDir + t.file;
      s.onload = () => { cache[id] = 1; boot(); };
      s.onerror = () => { body.innerHTML = '<p class="tool-tip">❌ 找不到工具文件 <code>' + esc(toolsDir + t.file) + '</code></p>'; };
      document.head.appendChild(s);
    }

    grid.addEventListener('click', (e) => {
      const c = e.target.closest('.tool-card'); if (!c) return;
      openView(c.dataset.tool); history.replaceState(null, '', 'tools.html#' + c.dataset.tool);
    });
    grid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const c = e.target.closest('.tool-card'); if (!c) return;
      e.preventDefault(); openView(c.dataset.tool); history.replaceState(null, '', 'tools.html#' + c.dataset.tool);
    });

    const h = decodeURIComponent((location.hash || '').replace('#', ''));
    if (h && manifest.some(t => t.id === h)) openView(h); else listView();
  }
  /* ========== ★★★ 工具页结束 ★★★ ========== */

  /* ★ 兜底：万一 playlist:ready 事件错过，3 秒内轮询补渲染 */
  function renderMusicGuard() {
    const host = $('#musicList'); if (!host) return;
    let tryN = 0, n = 0;
    const t = setInterval(() => {
      const cards = $$('[data-music-card]').length;
      n = window.Player && window.Player.list ? window.Player.list.length : 0;
      if (cards > 0 || tryN++ > 12) { clearInterval(t); return; }
      if (n > 0) { host.innerHTML = ''; renderMusicPage(); clearInterval(t); }
    }, 250);
  }

  function empty(text) {
    return `<div class="empty-state"><div class="big">${esc(text)}</div><div>写点什么放进来吧 ✨</div></div>`;
  }

  /* ---------- 启动 ---------- */
  function boot() {
    if (!window.BLOG || !window.BLOG.config) return;
    renderHome();
    renderArchives();
    renderTags();
    renderPost();
    renderMusicPage();
    renderGallery();
    renderToolsPage();   /* ★ 新增 */
    renderComments();
    renderMusicGuard();  /* ★ 兜底补渲染 */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
