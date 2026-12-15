/* =========================================================
 *  高级感翻页时钟 —— 工具版
 *  id: flipclock   （和 index.json 一致）
 * ========================================================= */
window.TOOLS = window.TOOLS || {};
window.TOOLS['flipclock'] = {
  title: '高级感时钟',
  render(root) {
    root.innerHTML = `
      <style>
        .fc-wrap{display:flex;flex-direction:column;align-items:center;gap:1.1rem;padding:.6rem 0 1rem}
        .fc-clock{display:flex;gap:clamp(6px,1.6vw,14px);align-items:center;flex-wrap:wrap;justify-content:center}
        .fc-unit{display:flex;gap:5px}
        .fc-card{
          position:relative;width:clamp(44px,9vw,74px);height:clamp(62px,12.6vw,104px);
          perspective:260px;font-family:var(--font-mono);
        }
        .fc-card div{
          position:absolute;left:0;right:0;height:50%;overflow:hidden;
          background:linear-gradient(135deg,#211f2e,#15141d);
          color:#eceaf3;display:flex;align-items:center;justify-content:center;
          font-size:clamp(1.7rem,5.6vw,2.9rem);font-weight:600;
          box-shadow:0 2px 10px rgba(0,0,0,.35);backface-visibility:hidden;
        }
        .fc-card .up{border-radius:9px 9px 0 0;align-items:flex-end;padding-bottom:2px;border-bottom:1px solid rgba(0,0,0,.5)}
        .fc-card .dn{border-radius:0 0 9px 9px;align-items:flex-start;padding-top:2px;top:50%;transform-origin:50% 0}
        .fc-card .flip{animation:fcFlip .6s ease-in-out;z-index:2;transform-origin:50% 100%}
        .fc-card .flip2{animation:fcFlip2 .6s ease-in-out;z-index:3}
        @keyframes fcFlip{0%{transform:rotateX(0)}100%{transform:rotateX(-90deg)}}
        @keyframes fcFlip2{0%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
        .fc-colon{font-family:var(--font-mono);font-size:clamp(1.4rem,4vw,2.2rem);color:var(--ink-3);animation:pulse 1.6s infinite}
        .fc-date{font-family:var(--font-serif);font-size:.92rem;color:var(--ink-2);letter-spacing:2px}
        .fc-cd{font-size:.82rem;color:var(--accent);font-family:var(--font-mono)}
      </style>
      <div class="fc-wrap">
        <div class="fc-clock" id="fcClock"></div>
        <div class="fc-date" id="fcDate"></div>
        <div class="fc-cd" id="fcCd"></div>
      </div>
      <div class="tool-actions">
        <button class="btn btn-primary" type="button" data-a="fs">全屏出片</button>
        <label class="tool-inline"><input type="checkbox" id="fcSec" checked> 秒</label>
        <label class="tool-inline"><input type="checkbox" id="fcCd"> 元旦倒计时</label>
      </div>
      <p class="tool-tip">纯 CSS 翻页 + 本地时间，不联网、不上传。全屏后按 F11 更沉浸，Esc 退出。</p>
    `;

    const clock = root.querySelector('#fcClock');
    const dateEl = root.querySelector('#fcDate');
    const cdEl = root.querySelector('#fcCd');
    const ckSec = root.querySelector('#fcSec');
    const ckCd = root.querySelector('#fcCd');
    let last = '', timer = null;

    const pad = n => String(n).padStart(2, '0');
    const card = (ch, key) =>
      `<span class="fc-card" data-k="${key}"><div class="up">${ch}</div><div class="dn">${ch}</div></span>`;

    function build() {
      const d = new Date();
      const parts = [
        card(pad(d.getHours())[0], 'h0'), card(pad(d.getHours())[1], 'h1'),
        ':', card(pad(d.getMinutes())[0], 'm0'), card(pad(d.getMinutes())[1], 'm1')
      ];
      if (ckSec.checked) parts.push(':', card(pad(d.getSeconds())[0], 's0'), card(pad(d.getSeconds())[1], 's1'));
      clock.innerHTML = parts.map(p =>
        p === ':' ? '<span class="fc-colon">:</span>' : p).join('');
    }

    function tick() {
      const d = new Date();
      const H = pad(d.getHours()), M = pad(d.getMinutes()), S = pad(d.getSeconds());
      const want = H + M + (ckSec.checked ? S : '');
      if (want !== last) {
        const s = String(last || '');
        (want.length === 6 ? [0,1,2,3,4,5] : [0,1,2,3]).forEach(i => {
          if (s[i] !== undefined && s[i] !== want[i]) {
            const el = clock.querySelector(`.fc-card[data-k="${['h0','h1','m0','m1','s0','s1'][i]}"]`);
            if (!el) return;
            const up = el.querySelector('.up'), dn = el.querySelector('.dn');
            dn.textContent = s[i]; up.textContent = want[i];
            el.querySelectorAll('.flip,.flip2').forEach(n => n.classList.remove('flip', 'flip2'));
            void el.offsetWidth;
            dn.classList.add('flip'); up.classList.add('flip2');
          }
        });
        last = want;
        const wk = ['日','一','二','三','四','五','六'][d.getDay()];
        dateEl.textContent = `${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日 · 星期${wk}`;
        if (ckCd.checked) {
          const ny = new Date(d.getFullYear() + 1, 0, 1, 0, 0, 0);
          const ms = ny - d;
          if (ms > 0) {
            const t = Math.floor(ms / 1000);
            cdEl.textContent = `距元旦 ${Math.floor(t/86400)} 天 ${pad(Math.floor(t%86400/3600))}:${pad(Math.floor(t%3600/60))}:${pad(t%60)}`;
          } else cdEl.textContent = '新年快乐 🎉';
        } else cdEl.textContent = '';
      }
    }

    function start() { stop(); build(); last = ''; tick(); timer = setInterval(tick, 1000); }
    function stop() { if (timer) clearInterval(timer); timer = null; }

    root.querySelector('.tool-actions').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'fs') {
        const el = root.querySelector('.fc-wrap');
        (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {});
      }
    });
    ckSec.addEventListener('change', start);
    ckCd.addEventListener('change', tick);

    start();
    // 面板切换走的是 innerHTML 替换，这里做个简单清理兜底
    const mo = new MutationObserver(() => { if (!document.body.contains(root)) stop(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }
};
