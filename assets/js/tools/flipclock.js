/* =========================================================
 *  高级感时钟 —— 跳转壳
 *  本体：assets/flipclock.html（原样保留，不改动）
 * ========================================================= */
window.TOOLS = window.TOOLS || {};
window.TOOLS['flipclock'] = {
  title: '高级感时钟',
  render(root) {
    const url = (window.BLOG && window.BLOG.base || '') + 'assets/flipclock.html';
    root.innerHTML = `
      <div style="text-align:center;padding:2.4rem 1rem">
        <div class="tool-icon" style="margin:0 auto 1.1rem">${window.BLOG.svg('i-clock')}</div>
        <h3 style="font-family:var(--font-serif);font-size:1.2rem;margin:0 0 .6rem">高级感时钟</h3>
        <p class="tool-tip" style="margin:0 0 1.4rem">
          这是一个全屏沉浸页面（深色木纹＋翻页动画＋齿轮设置），<br>
          点下面按钮在新标签打开，效果最完整。
        </p>
        <div class="tool-actions" style="justify-content:center;margin:0">
          <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">打开时钟 →</a>
          <a class="btn btn-ghost" href="${url}">当前页打开</a>
        </div>
      </div>`;
  }
};
