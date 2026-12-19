/* =========================================================
 *  core.js —— 全站通用运行时
 *  1. 注入 site.config → 标题 / 导航 / 页脚 / 社交
 *  2. 主题切换（浅色「暮色」/ 深色「夜航」）+ 跟随系统
 *  3. 全站搜索（本地索引 search-index.json，零后端）
 *  4. 全局音乐播放器（单实例，翻页不中断，模式与音量记忆在本地）
 *  5. 星空 Canvas / 滚动显现 / 阅读进度 / 回到顶部 / 灯箱
 *
 *  ★ 本次改动（外链曲支持）：
 *    - 新增 normalizeTrack()：兼容 name/title、url/src 两种字段名
 *    - 新增 isExtTrack()：识别站外链接（QQ音乐/网易云/B站等）
 *    - loadList 用 normalizeTrack 归一化；外链曲不配 src，改走 window.open
 *    - 新增 openExt() 统一跳转；paint()/play()/toggle()/next() 跳过外链曲
 *    - 对外暴露 Player.isExt / Player.normalizeTrack / Player.platName 供 app.js 用
 * ========================================================= */
(function () {
  'use strict';

  /* ============ 0. 小工具 ============ */
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const svg = (id, cls) =>
    `<svg class="${cls || ''}" aria-hidden="true"><use href="${''}assets/icons/sprite.svg#${id}"></use></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
  const fmtDate = (d, f) => {
    if (!d) return '';
    const dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt)) return String(d);
    const p = (n) => String(n).padStart(2, '0');
    return (f || 'YYYY年MM月DD日')
      .replace('YYYY', dt.getFullYear()).replace('MM', p(dt.getMonth() + 1)).replace('DD', p(dt.getDate()));
  };
  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  };
  const debounce = (fn, ms) => {
    let t; return function () { clearTimeout(t); const a = arguments, c = this; t = setTimeout(() => fn.apply(c, a), ms || 200); };
  };
  const deep = (document.body.dataset.level || '0');
  const base = deep === '0' ? '' : '../'.repeat(Number(deep));

  /* ============ ★ 外链识别（全站唯一口径） ============ */
  const AUDIO_EXT = /\.(mp3|m4a|aac|flac|ogg|opus|wav|weba|webm)(\?|#|$)/i;
  const PLATFORMS = [
    ['y.qq.com', 'QQ音乐'], ['qqmusic', 'QQ音乐'],
    ['music.163.com', '网易云'], ['163cn.tv', '网易云'],
    ['bilibili.com', '哔哩哔哩'], ['b23.tv', '哔哩哔哩'],
    ['spotify.com', 'Spotify'], ['kugou.com', '酷狗'],
    ['kuwo.cn', '酷我'], ['xiami.com', '虾米'], ['youtube.com', 'YouTube'], ['youtu.be', 'YouTube']
  ];
  /* 判断是否为站外链接：http(s) 开头 且 不是音频文件直链 */
  function isExtTrack(t) {
    if (!t) return false;
    if (t.external === true) return true;
    if (t.external === false) return false;
    const u = String(t.url || t.src || '').trim();
    return /^https?:\/\//i.test(u) && !AUDIO_EXT.test(u);
  }
  function platName(t) {
    if (t && t.platform) return String(t.platform);
    const u = String((t && (t.url || t.src)) || '').toLowerCase();
    for (let i = 0; i < PLATFORMS.length; i++) if (u.indexOf(PLATFORMS[i][0]) >= 0) return PLATFORMS[i][1];
    return '站外';
  }
  /* 把 playlist.json 的一条记录归一化成内部统一结构
   * 兼容：后台存的 {name,url} 与文档写的 {title,src} 两种字段名 */
  function normalizeTrack(m) {
    m = m || {};
    const rawUrl = m.url || m.src || '';
    const ext = /^https?:\/\//i.test(rawUrl) && !AUDIO_EXT.test(rawUrl);
    const src = ext ? '' : (rawUrl ? (base + String(rawUrl).replace(/^\.?\//, '')) : '');
    const link = ext ? String(rawUrl) : (m.url && !/^https?:/i.test(m.url) ? base + String(m.url).replace(/^\.?\//, '') : (m.link || ''));
    return {
      title: m.title || m.name || '未命名',
      artist: m.artist || m.singer || '未知',
      src: src,
      url: link,
      external: ext,
      platform: platName({ url: rawUrl, platform: m.platform }),
      cover: m.cover ? base + String(m.cover).replace(/^\.?\//, '') : base + 'assets/img/cover-default.svg',
      duration: m.duration || 0,
      note: m.note || ''
    };
  }
  function openExt(t) {
    const u = t && (t.url || t.src);
    if (!u) return false;
    window.open(u, '_blank', 'noopener');
    return true;
  }

  window.BLOG = { $, $$, svg, esc, fmtDate, fmtTime, debounce, base, config: null,
    isExtTrack, platName, normalizeTrack,
    initReveal: () => initReveal() };

  /* ============ 1. 站点信息注入 ============ */
  function injectSite(cfg) {
    window.BLOG.config = cfg;
    document.documentElement.lang = cfg.lang || 'zh-CN';
    $$('[data-site-title]').forEach(el => { el.textContent = cfg.title; });
    $$('[data-site-subtitle]').forEach(el => { el.textContent = cfg.subtitle; });
    $$('[data-site-author]').forEach(el => { el.textContent = cfg.author; });
    $$('[data-site-desc]').forEach(el => { el.textContent = cfg.description; });

    const nav = $('#nav');
    if (nav && cfg.nav) {
      const here = location.pathname.split('/').pop() || 'index.html';
      nav.innerHTML = cfg.nav.map(n =>
        `<a class="nav-link${n.href === here ? ' is-active' : ''}" href="${base}${n.href}">
           ${svg('i-' + n.icon)}<span>${esc(n.text)}</span>
         </a>`).join('');
    }
    const soc = $('#socialLinks');
    if (soc && cfg.social) {
      soc.innerHTML = cfg.social.map(s =>
        `<a class="icon-btn" href="${/^(https?:|mailto:)/.test(s.href) ? s.href : base + s.href}"
            title="${esc(s.name)}" aria-label="${esc(s.name)}" ${s.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>
           ${svg('i-' + s.icon)}
         </a>`).join('');
    }
    const fl = $('#footerLinks');
    if (fl && cfg.footer && cfg.footer.links) {
      fl.innerHTML = cfg.footer.links.map(l =>
        `<a href="${/^https?:/.test(l.href) ? l.href : base + l.href}"
            ${l.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${esc(l.text)}</a>`).join('') +
        `<span>© ${new Date().getFullYear()} ${esc(cfg.author)}</span>`;
    }
    const fn = $('#footerNote'); if (fn && cfg.footer) fn.textContent = cfg.footer.note;
    const fb = $('#footerBrand'); if (fb) fb.textContent = cfg.title;
    $$('[data-avatar]').forEach(el => { el.src = base + (cfg.avatar || 'assets/img/avatar.svg'); el.alt = cfg.author; });
  }

  /* ============ 2. 主题 ============ */
  const THEME_KEY = 'aurora-theme';
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(saved || (sysDark ? 'dark' : 'light'), false);
    const btn = $('#themeToggle');
    if (btn) btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(next, true);
    });
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(THEME_KEY)) setTheme(e.matches ? 'dark' : 'light', false);
      });
    }
  }
  function setTheme(t, persist) {
    document.documentElement.setAttribute('data-theme', t);
    const btn = $('#themeToggle');
    if (btn) {
      btn.innerHTML = svg(t === 'dark' ? 'i-sun' : 'i-moon');
      btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色' : '切换到深色');
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#12111a' : '#faf8f4');
    if (persist) localStorage.setItem(THEME_KEY, t);
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }

  /* ============ 3. 搜索 ============ */
  let SEARCH_INDEX = null;
  async function loadIndex() {
    if (SEARCH_INDEX) return SEARCH_INDEX;
    try {
      const r = await fetch(base + 'search-index.json', { cache: 'no-cache' });
      if (!r.ok) throw 0;
      SEARCH_INDEX = await r.json();
    } catch (e) { SEARCH_INDEX = []; }
    return SEARCH_INDEX;
  }
  function initSearch() {
    const panel = $('#searchPanel'), toggle = $('#searchToggle'),
      input = $('#searchInput'), out = $('#searchResults');
    if (!panel || !toggle) return;

    const open = () => {
      panel.classList.add('is-open'); document.body.style.overflow = 'hidden';
      setTimeout(() => input.focus(), 60); loadIndex().then(() => run(input.value));
    };
    const close = () => { panel.classList.remove('is-open'); document.body.style.overflow = ''; };
    toggle.addEventListener('click', open);
    $('.search-close', panel) && $('.search-close', panel).addEventListener('click', close);
    panel.addEventListener('click', (e) => { if (e.target === panel) close(); });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); panel.classList.contains('is-open') ? close() : open(); }
      if (e.key === 'Escape' && panel.classList.contains('is-open')) close();
      if (!panel.classList.contains('is-open') && e.key === '/' && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); open(); }
    });

    function run(q) {
      q = (q || '').trim().toLowerCase();
      if (!q) { out.innerHTML = '<div class="search-empty">输入关键词，搜索标题、摘要、标签与正文</div>'; return; }
      const idx = SEARCH_INDEX || [];
      const scored = [];
      idx.forEach(p => {
        let s = 0;
        const t = (p.title || '').toLowerCase();
        if (t.includes(q)) s += 10;
        if (t.startsWith(q)) s += 6;
        ((p.tags || []).forEach ? p.tags : []).forEach(tag => { if (String(tag).toLowerCase().includes(q)) s += 5; });
        if ((p.excerpt || '').toLowerCase().includes(q)) s += 3;
        if ((p.content || '').toLowerCase().includes(q)) s += 1;
        if (s > 0) scored.push({ p, s });
      });
      scored.sort((a, b) => b.s - a.s);
      const top = scored.slice(0, 12);
      out.innerHTML = top.length ? top.map(({ p }) => `
        <a class="search-hit" href="${base}${p.url}">
          <div class="search-hit-title">${esc(p.title)}</div>
          <div class="search-hit-meta">${esc(fmtDate(p.date))} · ${esc((p.tags || []).join(' / ') || '随笔')}</div>
        </a>`).join('')
        : `<div class="search-empty">没有找到「${esc(q)}」，换个词试试？</div>`;
    }
    input.addEventListener('input', debounce(() => run(input.value), 160));
    run('');
  }

  /* ============ 4. 音乐播放器 ============ */
  const LS_VOL = 'aurora-vol', LS_MODE = 'aurora-mode';
  const Player = {
    el: null, audio: null, list: [], cur: -1, mode: 'order', demoTimer: null,
    init(cfg) {
      if (!cfg || cfg.enabled === false) return;
      this.build();
      this.bind();
      window.Player = this;
    },
    build() {
      const wrap = document.createElement('div');
      wrap.className = 'player';
      wrap.id = 'player';
      wrap.innerHTML = `
        <img class="player-cover" id="pCover" alt="">
        <div class="player-meta">
          <div class="player-title" id="pTitle">—</div>
          <div class="player-artist" id="pArtist">—</div>
        </div>
        <div class="player-progress" id="pBar"><div class="player-progress-fill" id="pFill"></div></div>
        <span class="player-time" id="pTime">0:00 / 0:00</span>
        <div class="player-btns">
          <button class="icon-btn" id="pShuffle" title="播放模式">${svg('i-shuffle')}</button>
          <button class="icon-btn" id="pPrev" title="上一首">${svg('i-prev')}</button>
          <button class="player-main" id="pMain" title="播放/暂停">${svg('i-play')}</button>
          <button class="icon-btn" id="pNext" title="下一首">${svg('i-next')}</button>
        </div>
        <audio id="pAudio" preload="none"></audio>`;
      document.body.appendChild(wrap);
      this.el = wrap;
      this.audio = $('#pAudio', wrap);
      this.mode = localStorage.getItem(LS_MODE) || 'order';
      this.audio.volume = parseFloat(localStorage.getItem(LS_VOL) || '0.8');
      this.renderMode();
    },
    bind() {
      const a = this.audio, self = this;
      $('#pMain').addEventListener('click', () => self.toggle());
      $('#pPrev').addEventListener('click', () => self.prev());
      $('#pNext').addEventListener('click', () => self.next(true));
      $('#pShuffle').addEventListener('click', () => {
        self.mode = self.mode === 'order' ? 'shuffle' : self.mode === 'shuffle' ? 'one' : 'order';
        localStorage.setItem(LS_MODE, self.mode); self.renderMode();
      });
      a.addEventListener('volumechange', () => localStorage.setItem(LS_VOL, String(a.volume)));
      a.addEventListener('timeupdate', () => {
        const pct = a.duration ? (a.currentTime / a.duration) * 100 : 0;
        $('#pFill').style.width = pct + '%';
        $('#pTime').textContent = fmtTime(a.currentTime) + ' / ' + fmtTime(a.duration);
      });
      a.addEventListener('ended', () => {
        if (self.mode === 'one') { a.currentTime = 0; a.play(); return; }
        self.next(true);
      });
      a.addEventListener('play', () => { self.el.classList.add('is-playing'); self.paint(); });
      a.addEventListener('pause', () => { self.el.classList.remove('is-playing'); self.paint(); });
      a.addEventListener('error', () => { /* 音频缺失时静默降级 */ });
      $('#pBar').addEventListener('click', (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (a.duration) a.currentTime = ((e.clientX - r.left) / r.width) * a.duration;
      });
      a.addEventListener('loadedmetadata', () => {
        if (isFinite(a.duration) && self.list[self.cur]) self.list[self.cur].duration = a.duration;
        $('#pTime').textContent = fmtTime(a.currentTime) + ' / ' + fmtTime(a.duration || 0);
      });
      window.addEventListener('beforeunload', () => {
        if (self.cur >= 0 && !a.paused) sessionStorage.setItem('aurora-playing', String(self.cur));
      });
    },
    renderMode() {
      const b = $('#pShuffle'); if (!b) return;
      const map = { order: '顺序播放', shuffle: '随机播放', one: '单曲循环' };
      b.title = map[this.mode];
      b.style.color = this.mode === 'order' ? '' : 'var(--accent)';
    },
    async loadList(src, fallback) {
      let list = null;
      if (src) {
        try {
          const r = await fetch(base + src, { cache: 'no-cache' });
          if (r.ok) list = await r.json();
        } catch (e) { /* 读不到就用 fallback */ }
      }
      const raw = (list && list.tracks) || (Array.isArray(list) ? list : null) || fallback || [];
      /* ★ 用 normalizeTrack 归一化：兼容 name/title、url/src，外链曲不打 src */
      this.list = raw.map(normalizeTrack);
      this.renderAll();
      this.restore();
      /* ★ 广播：loadList 是 async，可能晚于 renderMusicPage，通知页面重画卡片 */
      document.dispatchEvent(new CustomEvent('playlist:ready', { detail: this.list }));
    },
    renderAll() {
      /* ★★★ 核心修复：音乐页的卡片 DOM 由 app.js 的 renderMusicPage() 负责，
       *     Player 只负责底部播放条和状态同步，不再往页面插入/操作任何音乐卡片 ★★★ */
      if (document.body.dataset.slug === 'music') {
        this.paint(); // 只更新底部播放条状态
        return;
      }
      this.renderCards();
      this.paint();
    },
    /* 只渲染 [data-music-card] 的播放状态（文章页内嵌卡片用） */
    renderCards() {
      const self = this;
      $$('[data-music-card]').forEach((el, i) => {
        el.classList.toggle('playing', i === self.cur);
        const st = $('.music-state', el);
        if (st) st.innerHTML = (i === self.cur) ? self.bars() : svg('i-play');
      });
    },
    bars() { return '<span class="music-embed-bars"><i></i><i></i><i></i></span>'; },
    paint() {
      const m = this.list[this.cur];
      if (!m) return;
      const playing = !this.audio.paused;
      $('#pTitle').textContent = m.title;
      /* ★ 外链曲在底部条标注平台名，不显示"演示曲目" */
      $('#pArtist').textContent = m.artist + (m.external ? ' · ' + m.platform + ' ↗' : (m.src ? '' : ' · 演示曲目（未配置音频）'));
      $('#pCover').src = m.cover;
      $('#pMain').innerHTML = svg(playing ? 'i-pause' : 'i-play');
      this.el.classList.toggle('is-up', this.cur >= 0);
      this.el.classList.toggle('is-playing', playing);
      this.el.classList.toggle('is-ext', !!m.external);   /* ★ 外链曲样式钩子 */
      /* ★ 音乐页跳过页面卡片的状态刷新（app.js 自己管），只刷底部条 */
      if (document.body.dataset.slug !== 'music') this.renderCards();
      $$('[data-music-title]').forEach((el) => { el.textContent = m.title; });
      $$('[data-music-artist]').forEach((el) => { el.textContent = m.artist; });
      $$('[data-music-cover]').forEach((el) => { el.src = m.cover; });
    },
    play(i) {
      if (i < 0 || i >= this.list.length) return;
      const m = this.list[i];
      this.cur = i;
      this.stopDemo();
      /* ★ 外链曲：不喂给 audio，直接跳平台 */
      if (m.external) {
        this.audio.pause(); this.audio.removeAttribute('src');
        this.el.classList.remove('is-playing');
        openExt(m);
        this.paint();
        return;
      }
      if (m.src) {
        if (this.audio.src !== m.src) this.audio.src = m.src;
        this.audio.play().catch(() => { /* 浏览器拦截自动播放，等用户手势 */ });
      } else {
        this.audio.pause(); this.audio.removeAttribute('src');
        let t = 0; const dur = m.duration || 210;
        this.el.classList.add('is-playing');
        $('#pTime').textContent = '0:00 / ' + fmtTime(dur);
        this.demoTimer = setInterval(() => {
          t += 1;
          $('#pFill').style.width = (t / dur * 100) + '%';
          $('#pTime').textContent = fmtTime(t) + ' / ' + fmtTime(dur);
          if (t >= dur) { this.stopDemo(); this.next(true); }
        }, 1000);
      }
      this.paint();
    },
    stopDemo() {
      if (this.demoTimer) { clearInterval(this.demoTimer); this.demoTimer = null; }
    },
    toggle() {
      if (this.cur < 0) { this.play(0); return; }
      const m = this.list[this.cur];
      /* ★ 外链曲：再点一次 = 再跳一次 */
      if (m && m.external) { openExt(m); this.paint(); return; }
      if (m && !m.src) {
        if (this.demoTimer) { this.stopDemo(); this.el.classList.remove('is-playing'); }
        else this.play(this.cur);
        this.paint(); return;
      }
      if (this.audio.paused) this.audio.play(); else this.audio.pause();
    },
    prev() {
      if (!this.list.length) return;
      /* ★ 跳过外链曲，避免切歌时莫名弹新标签 */
      let i = this.cur, n = 0;
      do { i = (i - 1 + this.list.length) % this.list.length; n++; } while (this.list[i].external && n < this.list.length);
      this.play(i);
    },
    next(auto) {
      if (!this.list.length) return;
      if (this.mode === 'shuffle' && auto) {
        let n = this.cur, guard = 0;
        if (this.list.length > 1) while ((n === this.cur || this.list[n].external) && guard++ < this.list.length * 3) n = Math.floor(Math.random() * this.list.length);
        this.play(n); return;
      }
      /* ★ 顺序/单曲：往后找第一首非外链曲；全是外链则不切 */
      let i = this.cur, n = 0;
      do { i = (i + 1) % this.list.length; n++; } while (this.list[i].external && n < this.list.length);
      if (this.list[i].external) return;   /* 全是外链曲，不自动跳 */
      this.play(i);
    },
    restore() {
      const last = sessionStorage.getItem('aurora-playing');
      if (last !== null && this.list[Number(last)]) { this.cur = Number(last); this.paint(); }
    }
  };
  window.Player = Player;

  /* ============ 5. 视觉：星空 / 显现 / 进度 / 灯箱 ============ */
  function initStarfield() {
    const cv = $('#starfield');
    if (!cv || !window.matchMedia) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cv.getContext('2d');
    let w, h, stars = [], shooting = [], raf, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(120, Math.floor((w * h) / 5200));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.4 + .3, a: Math.random(), sp: Math.random() * .012 + .004,
        ph: Math.random() * Math.PI * 2
      }));
    };
    const dark = () => document.documentElement.getAttribute('data-theme') === 'dark';
    function tick(t) {
      ctx.clearRect(0, 0, w, h);
      const dust = dark() ? '255,255,255' : '123,108,246';
      stars.forEach(s => {
        s.a += s.sp * (s.a > .5 ? -1 : 1) * 0.02 + Math.sin(t / 1400 + s.ph) * .004;
        s.a = Math.max(.08, Math.min(.75, s.a));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.3);
        ctx.fillStyle = `rgba(${dust},${s.a})`; ctx.fill();
      });
      if (Math.random() < .008 && shooting.length < 2) {
        const sx = Math.random() * w * .7 + w * .2;
        shooting.push({ x: sx, y: -10, vx: -6.5, vy: 3.4, life: 1, len: 90 + Math.random() * 70 });
      }
      shooting = shooting.filter(s => s.life > 0 && s.y < h + 40);
      shooting.forEach(s => {
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * s.len / 6, s.y - s.vy * s.len / 6);
        g.addColorStop(0, `rgba(255,255,255,${.85 * s.life})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * s.len / 6, s.y - s.vy * s.len / 6); ctx.stroke();
        s.x += s.vx; s.y += s.vy; s.life -= .012;
      });
      raf = requestAnimationFrame(tick);
    }
    resize(); raf = requestAnimationFrame(tick);
    window.addEventListener('resize', debounce(resize, 200));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(tick);
    });
  }

  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || !items.length) { items.forEach(el => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach(e => {
        if (e.isIntersecting) {
          const d = e.target.dataset.delay || 0;
          setTimeout(() => e.target.classList.add('is-in'), d);
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    items.forEach(el => io.observe(e.target));
  }

  function initScrollUI() {
    const bar = $('.read-bar'), top = $('.to-top'), header = $('.header');
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
      if (top) top.classList.toggle('is-show', y > 500);
      if (header) header.classList.toggle('is-stuck', y > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  function initLightbox() {
    let box = null;
    const ensure = () => {
      if (box) return box;
      box = document.createElement('div');
      box.className = 'lightbox'; box.id = 'lightbox';
      box.innerHTML = `<button class="lightbox-close" aria-label="关闭">${svg('i-close')}</button><img alt=""><div class="lightbox-cap"></div>`;
      document.body.appendChild(box);
      box.addEventListener('click', (e) => {
        if (e.target === box || e.target.closest('.lightbox-close')) {
          box.classList.remove('is-open'); document.body.style.overflow = '';
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && box.classList.contains('is-open')) { box.classList.remove('is-open'); document.body.style.overflow = ''; }
      });
      return box;
    };
    document.addEventListener('click', (e) => {
      const img = e.target.closest('.prose img, .gallery-item img, [data-zoom]');
      if (!img) return;
      const b = ensure();
      $('img', b).src = img.src;
      $('img', b).alt = img.alt || '';
      const fig = img.closest('figure');
      const capEl = img.closest('.gallery-item') && $('.gallery-item figcaption', img.closest('.gallery-item'));
      $('.lightbox-cap', b).textContent = img.alt || (fig && $('figcaption', fig) ? $('figcaption', fig).textContent : '') || '';
      b.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });
  }

  /* ============ 6. 启动 ============ */
  function boot() {
    const cfg = window.SITE_CONFIG;
    if (!cfg) { console.warn('[blog] 未找到 site.config.js，请先运行 scripts/build.js 生成 assets/js/site-data.js'); return; }
    injectSite(cfg);
    initTheme();
    initSearch();
    initStarfield();
    initReveal();
    initScrollUI();
    initLightbox();

    /* 音乐页：物理删除文章内嵌用的 .music-embed（防止 markdown 渲染残留） */
    if (document.body.dataset.slug === 'music') {
      $$('.music-embed').forEach(el => el.remove());
      $$('.music-embed-playlist').forEach(el => el.remove());
    }

    Player.init(cfg.music);
    if (cfg.music && cfg.music.enabled) Player.loadList(cfg.music.playlistSrc, cfg.music.fallback);
    window.BLOG.ready = true;
    document.dispatchEvent(new CustomEvent('blog:ready'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
