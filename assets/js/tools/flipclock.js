/* =========================================================
 *  高级感时钟 —— 跳转壳
 *  本体：assets/flipclock.html
 * ========================================================= */
window.TOOLS = window.TOOLS || {};
window.TOOLS['flipclock'] = {
  title: '高级感时钟',

  render(root) {
    const base = (window.BLOG && window.BLOG.base) || '';
    const url = base + 'assets/flipclock.html';

    root.innerHTML = `
      <div style="text-align:center;padding:2.2rem 1rem">
        <div style="font-size:2.4rem;line-height:1;margin-bottom:1rem">🕰</div>
        <h3 style="font-family:var(--font-serif);font-size:1.2rem;margin:0 0 .6rem">高级感时钟</h3>
        <p class="tool-tip" style="margin:0 0 1.4rem;line-height:1.7">
          深色木纹＋翻页动画＋农历日期，右下角齿轮可设置。<br>
          全屏沉浸页面，点按钮在新标签打开效果最完整。
        </p>
        <div class="tool-actions" style="justify-content:center;margin:0">
          <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">打开时钟 →</a>
          <a class="btn btn-ghost" href="${url}">当前页打开</a>
        </div>
      </div>`;
  }
};
