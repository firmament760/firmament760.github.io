/* =========================================================
 *  天穹博客 · 站点配置
 *  所有可改的东西基本都在这里，写完不用碰 HTML
 * ========================================================= */
module.exports = {
  /* ---------- 基础信息 ---------- */
  title: '天穹博客',
  subtitle: '飞向更远的地方',
  author: '天穹',
  avatar: 'assets/img/avatar.svg',
  siteUrl: 'https://firmament760.github.io',
  lang: 'zh-CN',
  description: '一个关于分享的博客。',
  keywords: '博客,摄影,音乐,随笔,静态博客,GitHub Pages',

  /* ---------- 品牌 Logo ---------- */
  brand: {
    logo: 'assets/img/天穹logo.png',   // Logo 图片路径
    logoAlt: '天穹博客',               // 图片 alt 文字（无障碍/SEO）
    logoHeight: 28                    // 显示高度（px），宽度自动等比
  },

  /* ---------- 仓库（评论 / 编辑链接都会用到） ---------- */
  repo: {
    owner: 'firmament760',
    name: 'firmament760.github.io',
    branch: 'main',
    postsPath: 'posts'
  },

  /* ---------- 顶部导航 ---------- */
  nav: [
    { text: '首页', href: 'index.html', icon: 'home' },
    { text: '归档', href: 'archives.html', icon: 'archive' },
    { text: '标签', href: 'tags.html', icon: 'tag' },
    { text: '音乐', href: 'music.html', icon: 'music' },
    { text: '相册', href: 'gallery.html', icon: 'image' },
    { text: '实用工具', href: 'tools.html', icon: 'tools' },   // ← 新增
    { text: '关于', href: 'about.html', icon: 'user' }
  ],

  /* ---------- 音乐播放器 ---------- */
  music: {
    enabled: true,
    playlistSrc: 'assets/js/playlist.json',
    fallback: []
  },

  /* ---------- 评论：giscus ---------- */
  comments: {
    enabled: true,
    repo: 'firmament760/firmament760.github.io',
    repoId: 'R_kgDOWRSf4A',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWRSf4M4DNwUO',
    mapping: 'pathname',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'bottom',
    lang: 'zh-CN',
    theme: 'preferred_color_scheme'
  },

  /* ---------- 社交链接 ---------- */
  social: [
    { name: 'GitHub', href: 'https://github.com/firmament760', icon: 'github' },
    { name: 'RSS', href: 'feed.xml', icon: 'rss' },
    { name: '邮箱', href: 'mailto:3348228706@qq.com', icon: 'mail' }
  ],

  /* ---------- 首页 Hero ---------- */
  hero: {
    greeting: '你好，欢迎来到这里',
    titleLines: ['在光的缝隙里', '写一些温柔的字'],
    desc: '这里没有算法推荐，只有按时令生长的随笔、拍糊了的照片，和若干首循环了很多遍的歌。',
    starfield: true
  },

  /* ---------- 站点公告 ---------- */
  announce: {
    enabled: true,
    file: '/announce.json',
    showOn: ['index'],
    position: 'greeting',
    maxLength: 0
  },

  /* ---------- 页脚 ---------- */
  footer: {
    showLogo: true,                    // 页脚是否显示 Logo
    note: '本站文字与照片均为原创(部分为转载)，转载请署名 © 天穹，记录风景与光影。',
    links: [
      { text: 'RSS 订阅', href: 'feed.xml' },
      { text: 'sitemap', href: 'sitemap.xml' }
    ]
  },

  /* ---------- 展示设置 ---------- */
  display: {
    perPage: 8,
    excerptLength: 110,
    showReadingTime: true,
    showViews: false,
    dateFormat: 'YYYY年MM月DD日'
  }
};
