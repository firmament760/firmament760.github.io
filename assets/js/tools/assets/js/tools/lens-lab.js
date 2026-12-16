/* =========================================================
 *  凸透镜成像规律演示 —— 跳转壳
 *  本体：assets/lens-lab.html
 * ========================================================= */
window.TOOLS = window.TOOLS || {};
window.TOOLS['lens-lab'] = {
  title: '凸透镜成像规律演示',

  render(root) {
    const base = (window.BLOG && window.BLOG.base) || '';
    const url = base + 'assets/lens-lab.html';

    root.innerHTML = `
      <div style="text-align:center;padding:2.2rem 1rem">
        <div style="font-size:2.4rem;line-height:1;margin-bottom:1rem">🔳</div>
        <h3 style="font-family:var(--font-serif);font-size:1.2rem;margin:0 0 .6rem">凸透镜成像规律演示</h3>
        <p class="tool-tip" style="margin:0 0 1.4rem;line-height:1.7">
          拖动蜡烛和透镜，像的位置、大小、虚实实时跟着变。<br>
          全屏页面，点按钮在新标签打开效果最完整。
        </p>
        <div class="tool-actions" style="justify-content:center;margin:0">
          <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">开始演示 →</a>
          <a class="btn btn-ghost" href="${url}">当前页打开</a>
        </div>
      </div>`;
  }
};
