/* ============================================================
 *  天穹博客 · 前台公告渲染
 *  读取 /announce.json，替换首页 Hero 问候语
 * ============================================================ */
(function () {
  // 从 window.SITE_CONFIG 读配置（构建时注入）
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.announce) || {
    enabled: true,
    file: '/announce.json',
    showOn: ['index'],
    position: 'greeting',
    maxLength: 0
  };
  if (!cfg.enabled) return;

  // 判断当前页面
  var path = location.pathname.split('/').pop() || 'index.html';
  var page = path.replace('.html', '') || 'index';
  if (cfg.showOn.indexOf(page) === -1) return;

  fetch(cfg.file + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) return;
      var title = (d.title || '').trim();
      var content = (d.content || '').trim();
      if (!title && !content) return;
      if (d.pin === false) return;

      // 拼文案：标题 + 内容
      var text = title && content ? title + '　' + content : (title || content);

      // 替换 Hero 问候语
      // 尝试多种选择器，兼容不同主题结构
      var selectors = [
        '[data-hero-greeting]',
        '.hero-greeting',
        '#hero-greeting',
        '.hero p',
        'section.hero p',
        '.greeting'
      ];
      var target = null;
      for (var i = 0; i < selectors.length; i++) {
        var el = document.querySelector(selectors[i]);
        if (el) { target = el; break; }
      }
      if (target) {
        target.textContent = text;
        target.style.color = '#4f8cff';
      } else if (cfg.position === 'banner') {
        // 找不到问候语元素时，降级为顶部横幅
        var bar = document.createElement('div');
        bar.style.cssText = 'background:linear-gradient(90deg,#4f8cff,#7b5cff);color:#fff;text-align:center;padding:10px 16px;font-size:14px;z-index:9999';
        bar.textContent = (d.pin ? '📌 ' : '') + text;
        document.body.insertBefore(bar, document.body.firstChild);
      }
    })
    .catch(function () { /* 静默失败，保持默认文案 */ });
})();
