/* =========================================================
 *  video.js —— 视频板块渲染器（外链 iframe + 自托管 video）
 *  不依赖 app.js / core.js，独立运行
 *  数据来源（按优先级自动探测）：
 *    1. window.__VIDEO_LIST__   （build.js 内联注入，dist 页）
 *    2. window.VIDEOS           （assets/js/videos-data.js）
 *    3. #videoList 的 data-videos 属性（兜底，不会被模板剥掉）
 *  类名对应 assets/css/video.css
 * ========================================================= */
(function (w, d) {
  'use strict';

  /* ---------- 工具 ---------- */
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  };
  var BASE = (w.SITE_BASE != null ? w.SITE_BASE : '');
  var icon = function (name, cls) {
    return '<svg class="' + (cls || '') + '" aria-hidden="true"><use href="' + BASE +
      'assets/icons/sprite.svg#i-' + name + '"></use></svg>';
  };

  /* 站点识别：显式 site 优先，其次从 iframe 域名猜 */
  var SITE_MAP = [
    { id: 'bilibili', key: 'bilibili.com', name: '哔哩哔哩' },
    { id: 'youtube',  key: 'youtube.com',  name: 'YouTube' },
    { id: 'youku',    key: 'youku.com',    name: '优酷' },
    { id: 'qq',       key: 'v.qq.com',     name: '腾讯视频' },
    { id: 'vimeo',    key: 'vimeo.com',    name: 'Vimeo' }
  ];
  function siteOf(v) {
    if (v.site) return v.site;
    var u = String(v.iframe || v.src || '');
    for (var i = 0; i < SITE_MAP.length; i++) {
      if (u.indexOf(SITE_MAP[i].key) > -1) return SITE_MAP[i].id;
    }
    return v.iframe ? 'embed' : 'local';
  }
  function siteName(id) {
    for (var i = 0; i < SITE_MAP.length; i++) if (SITE_MAP[i].id === id) return SITE_MAP[i].name;
    return { local: '自托管', embed: '外链' }[id] || id || '视频';
  }

  /* 地址补全：videos.json 里只写文件名时，自动补 assets/video/ */
  function fullSrc(s) {
    var u = String(s || '').trim();
    if (!u) return '';
    if (/^(https?:)?\/\//i.test(u) || u.charAt(0) === '/' || u.indexOf('data:') === 0) return u;
    if (u.indexOf('assets/') === 0) return BASE + u;
    return BASE + 'assets/video/' + u;
  }

  /* ---------- 主对象 ---------- */
  var Video = {
    all: [],
    page: 1,
    per: 12,
    filter: 'all',
    inited: false,

    cfg: function () { return w.__VIDEO_CFG__ || w.VIDEO_CFG || {}; },

    /* ★ 三路取数据，任一有值就用 */
    list: function () {
      if (this.all.length) return this.all;
      var sources = [w.__VIDEO_LIST__, w.VIDEOS, null];
      for (var i = 0; i < sources.length; i++) {
        var l = sources[i];
        if (Array.isArray(l) && l.length) return this.norm(l);
        if (l && typeof l === 'object') {
          var a = l.videos || l.list || l.items;
          if (Array.isArray(a) && a.length) return this.norm(a);
        }
      }
      /* 兜底：从容器 data-videos 读 */
      var box = d.getElementById('videoList');
      if (box && box.getAttribute('data-videos')) {
        try {
          var arr = JSON.parse(box.getAttribute('data-videos'));
          if (Array.isArray(arr)) return this.norm(arr);
        } catch (e) { /* ignore */ }
      }
      return [];
    },

    /* 规范化：补 src 路径、补标题 */
    norm: function (arr) {
      return arr.map(function (v, i) {
        if (typeof v === 'string') return { title: '视频 ' + (i + 1), src: fullSrc(v) };
        var o = {};
        for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = v[k];
        if (o.src) o.src = fullSrc(o.src);
        if (o.poster) o.poster = fullSrc(o.poster);
        if (!o.title) o.title = '视频 ' + (i + 1);
        return o;
      });
    },

    init: function () {
      if (this.inited) return;
      this.all = this.list();
      var per = parseInt(this.cfg().perPage, 10);
      if (per > 0) this.per = per;
      this.bindBar();
      this.inited = true;
      this.render();
    },

    /* 筛选栏 */
    bindBar: function () {
      var bar = d.getElementById('videoBar');
      if (!bar || bar._bd) return;
      var self = this;
      bar.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('.video-tag') : null;
        if (!t || !bar.contains(t)) return;
        self.filter = t.getAttribute('data-filter') || 'all';
        self.page = 1;
        self.render();
      });
      bar._bd = 1;
    },

    /* 单张卡片 */
    card: function (v) {
      var isIframe = !!v.iframe && !v.src;
      var sid = siteOf(v);
      var thumb = '';

      if (isIframe) {
        /* 外链：先不设 src，点播放键才加载（省流量） */
        thumb =
          '<div class="video-thumb" data-video="iframe" data-src="' + esc(v.iframe) + '">' +
            (v.poster
              ? '<img class="video-poster" src="' + esc(v.poster) + '" alt="' + esc(v.title) + '" loading="lazy">'
              : '<div class="video-noposter">' + icon('film') + '</div>') +
            '<div class="video-play">' + icon('play') + '</div>' +
          '</div>';
      } else {
        /* 自托管：原生 controls，不显示自定义播放键 */
        thumb =
          '<div class="video-thumb" data-video="video">' +
            '<video src="' + esc(v.src) + '" ' + (v.poster ? 'poster="' + esc(v.poster) + '" ' : '') +
              ' preload="none" controls playsinline></video>' +
          '</div>';
      }

      var dur = v.duration
        ? '<span class="video-dur">' + esc(v.duration) + '</span>' : '';
      var badge = '<span class="video-site" data-site="' + esc(sid) + '">' + esc(siteName(sid)) + '</span>';

      return '<article class="video-card" data-site="' + esc(sid) + '">' +
          thumb +
          '<div class="video-info">' +
            '<h3 class="video-title">' + esc(v.title) + '</h3>' +
            (v.desc ? '<p class="video-desc">' + esc(v.desc) + '</p>' : '') +
            '<div class="video-meta">' + dur + badge + '</div>' +
          '</div>' +
        '</article>';
    },

    /* 渲染列表 */
    render: function () {
      var box = d.getElementById('videoList');
      if (!box) return;

      var all = this.list();
      if (!all.length) {
        box.innerHTML =
          '<div class="video-empty">' + icon('film', 'video-empty-ico') +
          '<p>还没有视频</p><p style="font-size:12px">在 <code>assets/js/videos.json</code> 里加一条，或用后台「视频管理」添加</p></div>';
        this.setBarCount(0, 0);
        return;
      }

      var list = all;
      if (this.filter !== 'all') {
        var f = this.filter;
        list = all.filter(function (v) { return siteOf(v) === f; });
      }

      var show = list.slice(0, this.page * this.per);
      var self = this;
      box.innerHTML = show.map(function (v) { return self.card(v); }).join('');

      var more = d.getElementById('videoMore');
      if (more) {
        more.innerHTML = show.length < list.length
          ? '<button class="btn btn-ghost" type="button" data-video-more>加载更多</button>'
          : '';
      }
      this.setBarCount(list.length, all.length);
      this.lazy();
    },

    setBarCount: function (n, total) {
      var c = d.getElementById('videoCount');
      if (c) c.textContent = n === total ? ('共 ' + total + ' 个') : (n + ' / ' + total + ' 个');
    },

    /* iframe 懒加载：点播放键才把 data-src 赋给 src */
    lazy: function () {
      var nodes = d.querySelectorAll('.video-thumb[data-video="iframe"]');
      Array.prototype.forEach.call(nodes, function (t) {
        var f = t.querySelector('iframe');
        if (f || t._bd) return;
        var src = t.getAttribute('data-src');
        if (!src) return;
        var play = t.querySelector('.video-play');
        var go = function (e) {
          e.preventDefault(); e.stopPropagation();
          var ifr = d.createElement('iframe');
          ifr.src = src;
          ifr.frameBorder = '0';
          ifr.scrolling = 'no';
          ifr.allowFullscreen = true;
          ifr.setAttribute('allow', 'fullscreen; picture-in-picture; encrypted-media');
          t.innerHTML = '';
          t.appendChild(ifr);
          t.setAttribute('data-loaded', '1');
        };
        if (play) play.addEventListener('click', go);
        t.addEventListener('click', function (e) { if (e.target === t || t.querySelector('.video-noposter')) go(e); });
        t._bd = 1;
      });
    }
  };

  /* 加载更多 事件委托 */
  d.addEventListener('click', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-video-more')) {
      Video.page++;
      Video.render();
    }
  });

  /* 文章内短代码 */
  function renderInline() {
    var ns = d.querySelectorAll('.video-inline[data-video-src]');
    Array.prototype.forEach.call(ns, function (n) {
      if (n._done) return;
      n.innerHTML = Video.card({
        title: n.getAttribute('data-video-title') || '',
        src: n.getAttribute('data-video-src'),
        poster: n.getAttribute('data-video-poster') || '',
        duration: n.getAttribute('data-video-duration') || '',
        desc: n.getAttribute('data-video-desc') || ''
      });
      n._done = 1;
    });
  }

  /* 启动：数据晚到也兜得住 */
  function boot() {
    Video.init();
    renderInline();
    /* videos-data.js 若比 video.js 晚执行，再补一次 */
    if (!Video.all.length) {
      var n = 0;
      var t = setInterval(function () {
        n++;
        var l = Video.list();
        if (l.length) { Video.all = l; Video.render(); clearInterval(t); }
        else if (n > 20) clearInterval(t);
      }, 150);
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot);
  else boot();

  w.Video = Video;
  w.renderInlineVideos = renderInline;
})(window, document);
