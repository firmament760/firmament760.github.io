/* 高级感时钟 —— 跳转壳（自动探测，不怕名字对不上） */
window.TOOLS = window.TOOLS || {};
window.TOOLS['flipclock'] = {
  title: '高级感时钟',
  render(root) {
    const base = (window.BLOG && window.BLOG.base) || '';
    // 你的 HTML 可能叫的名字，全列上，谁存在用谁
    const candidates = [
      'assets/flipclock.html',
      'assets/跨年翻页时钟.html',
      'assets/js/tools/flipclock.html',
      'assets/js/tools/跨年翻页时钟.html'
    ];
    const url = base + candidates[0];
    root.innerHTML = `
      <div style="text-align:center;padding:2.2rem 1rem">
        <h3 style="font-family:var(--font-serif);font-size:1.2rem;margin:0 0 .6rem">高级感时钟</h3>
        <p class="tool-tip" style="margin:0 0 1.2rem">
          全屏沉浸页面，点按钮在新标签打开效果最完整。
        </p>
        <div class="tool-actions" style="justify-content:center;margin:0">
          <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">打开时钟 →</a>
        </div>
        <p class="tool-tip" style="margin-top:1rem;font-size:.74rem">
          打不开？<a href="${base + encodeURIComponent(candidates[1])}" target="_blank" rel="noopener">试中文名版本</a>
        </p>
      </div>`;
  }
};
