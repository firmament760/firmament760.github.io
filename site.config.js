/* =========================================================
 *  星野手帖 · 站点配置
 *  所有可改的东西基本都在这里，写完不用碰 HTML
 * ========================================================= */
module.exports = {
  /* ---------- 基础信息 ---------- */
  title: '星野手帖',
  subtitle: '把日子写成一首慢歌',
  author: '星野',
  avatar: 'assets/img/avatar.svg',
  siteUrl: 'https://yourname.github.io/aurora-blog', // 改成你的 GitHub Pages 地址
  lang: 'zh-CN',
  description: '一个关于摄影和碎碎念的静态博客，用 Markdown 写字，用 GitHub 托管。',
  keywords: '博客,摄影,音乐,随笔,静态博客,GitHub Pages',

  /* ---------- 仓库（评论 / 编辑链接都会用到） ---------- */
  repo: {
    owner: 'yourname',        // ← 改成你的 GitHub 用户名
    name: 'aurora-blog',      // ← 改成你的仓库名
    branch: 'main',
    // 文章源文件所在目录（用于"在 GitHub 上编辑"链接）
    postsPath: 'posts'
  },

  /* ---------- 顶部导航 ---------- */
  nav: [
    { text: '首页', href: 'index.html', icon: 'home' },
    { text: '归档', href: 'archives.html', icon: 'archive' },
    { text: '标签', href: 'tags.html', icon: 'tag' },
    { text: '音乐', href: 'music.html', icon: 'music' },
    { text: '相册', href: 'gallery.html', icon: 'image' },
    { text: '关于', href: 'about.html', icon: 'user' }
  ],


  /* ---------- 音乐播放器 ----------
     纯静态自托管方案：把 mp3 放进 assets/music/，或在 tracks 里直接填外链。
     网易云 / QQ 音乐没有公开的免费播放接口，所以走自托管——换来完全离线可用、
     不怕接口关停，代价是只放你有权放的歌。
     playlist.json 里 tracks 现在是空的，往里加歌即可，改歌单不用动这里。 */
  music: {
    enabled: true,
    // 歌曲清单文件（相对根目录）。读不到时退回下面的 fallback
    playlistSrc: 'assets/js/playlist.json',
    fallback: []
  },

  /* ---------- 评论：giscus（GitHub Discussions 驱动，无需后端） ---------- */
  /* 开启步骤：
     1. 仓库 Settings → General → Features → 勾选 Discussions
     2. 安装 giscus app：https://github.com/apps/giscus（只授权这一个仓库）
     3. 打开 https://giscus.app/zh-CN，填入仓库，拿到下面几个值
     4. 把 enabled 改成 true
  */
  comments: {
    enabled: false,
    repo: 'yourname/aurora-blog',     // owner/repo
    repoId: '',
    category: 'Announcements',
    categoryId: '',
    mapping: 'pathname',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'bottom',
    lang: 'zh-CN'
  },

  /* ---------- 社交链接 ---------- */
  social: [
    { name: 'GitHub', href: 'https://github.com/yourname', icon: 'github' },
    { name: 'RSS', href: 'feed.xml', icon: 'rss' },
    { name: '邮箱', href: 'mailto:hi@example.com', icon: 'mail' }
  ],

  /* ---------- 首页 Hero ---------- */
  hero: {
    greeting: '你好，欢迎来到这里',
    titleLines: ['在光的缝隙里', '写一些温柔的字'],
    desc: '这里没有算法推荐，只有按时令生长的随笔、拍糊了的照片，和若干首循环了很多遍的歌。',
    // 主页流星/星点特效
    starfield: true
  },

  /* ---------- 页脚 ---------- */
  footer: {
    note: '本站由 GitHub Pages 驱动，文字与照片均为原创，转载请署名。',
    links: [
      { text: 'RSS 订阅', href: 'feed.xml' },
      { text: 'sitemap', href: 'sitemap.xml' },
      { text: '在 GitHub 上编辑本站', href: 'https://github.com/yourname/aurora-blog' }
    ]
  },

  /* ---------- 展示设置 ---------- */
  display: {
    perPage: 8,            // 首页每页文章数
    excerptLength: 110,    // 摘要字数
    showReadingTime: true,
    showViews: false,      // 静态站没有访客统计，保持 false
    dateFormat: 'YYYY年MM月DD日'
  }
};
