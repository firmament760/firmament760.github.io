/* Markdown → HTML：音乐短代码、图片 figure 化、标题锚点、代码块高亮 */
const { marked } = require('marked');
const hljs = require('highlight.js');

/* ---------- 音乐短代码 ----------
 * 单曲：
 *   :::music 0
 *   可选的一行说明
 *   :::
 * 歌单：
 *   :::playlist 我的深夜歌单
 *   0,2,4
 *   :::
 * 简写：{{music 3}}
 * 数字 = assets/js/playlist.json 里 tracks 的下标（从 0 开始）
 */
function parseMusicShortcode(src, playlist) {
  const tracks = (playlist && playlist.tracks) || [];
  const card = (i, noteOverride) => {
    const m = tracks[i];
    if (!m) return `<p style="color:var(--ink-3)">[歌单里没有第 ${i} 首 —— 去 assets/js/playlist.json 登记]</p>`;
    const cover = m.cover || 'assets/img/cover-default.svg';
    const note = noteOverride || m.note || '';
    return `<div class="music-embed" data-music-card data-track="${i}" tabindex="0" role="button" aria-label="播放 ${m.title}">
      <img class="music-embed-cover" src="${cover}" alt="${m.title}" data-music-cover>
      <div class="music-embed-info">
        <p class="music-embed-title" data-music-title>${m.title}</p>
        <p class="music-embed-artist" data-music-artist>${m.artist}${note ? ' · ' + note : ''}</p>
      </div>
      <button class="music-embed-btn" tabindex="-1" aria-hidden="true">
        <svg aria-hidden="true"><use href="assets/icons/sprite.svg#i-play"></use></svg>
      </button>
    </div>`;
  };

  src = src.replace(/:::playlist[ \t]*(.*?)\n([\s\S]*?):::/g, (_, title, body) => {
    const idxs = (body.match(/\d+/g) || []).map(Number).filter((i) => tracks[i]);
    if (!idxs.length) return '';
    const rows = idxs.map((i) => {
      const m = tracks[i];
      return `<li data-music-card data-track="${i}" tabindex="0" role="button">
        <span class="idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="nm">${m.title} <em style="color:var(--ink-3);font-style:normal;font-size:.8rem">/ ${m.artist}</em></span>
        <span class="du">${fmtSec(m.duration)}</span>
      </li>`;
    }).join('');
    return `<div class="music-embed-playlist">
      <h4>${(title || '').trim() || '本文章单'}</h4>
      <ul>${rows}</ul>
    </div>`;
  });

  src = src.replace(/:::music[ \t]*(\d+)[ \t]*\n?([\s\S]*?):::/g, (_, i, note) => card(Number(i), (note || '').trim()));
  src = src.replace(/\{\{\s*music\s+(\d+)\s*\}\}/g, (_, i) => card(Number(i), ''));
  return src;
}
const fmtSec = (s) => {
  s = Number(s) || 0; const m = Math.floor(s / 60);
  return m + ':' + String(Math.floor(s % 60)).padStart(2, '0');
};

/* ---------- marked 配置 ---------- */
const renderer = new marked.Renderer();

let anchorSeed = 0;
renderer.heading = function (text, level) {
  const raw = String(text).replace(/<[^>]+>/g, '');
  anchorSeed++;
  const id = 'h-' + raw.trim().toLowerCase().replace(/[\s]+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '').slice(0, 60) + '-' + anchorSeed;
  return `<h${level} id="${id}">${text}</h${level}>`;
};

renderer.image = function (href, title, text) {
  const cap = (text || '').trim();
  const t = title ? ` title="${title}"` : '';
  return `<figure><img src="${href}" alt="${cap}"${t} loading="lazy">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
};

renderer.code = function (code, lang) {
  const l = (lang || '').split(/\s+|:|,/)[0];
  let html;
  try {
    html = l && hljs.getLanguage(l)
      ? hljs.highlight(code, { language: l, ignoreIllegals: true }).value
      : hljs.highlightAuto(code).value;
  } catch (e) { html = code; }
  const lb = l ? `<span style="float:right;font-size:.72rem;color:#8f8aa8;font-family:var(--font-mono)">${l}</span>` : '';
  return `<pre><code class="hljs language-${l || 'text'}">${lb}${html}</code></pre>`;
};

renderer.link = function (href, title, text) {
  const ext = /^https?:/i.test(href);
  return `<a href="${href}"${title ? ` title="${title}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
};

marked.setOptions({ renderer, gfm: true, breaks: false, smartypants: true });

/* ---------- 摘要提取 ---------- */
function excerptOf(mdText, len) {
  const plain = mdText
    .replace(/```[\s\S]*?```/g, '')
    .replace(/:::[\s\S]*?:::/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~\-\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const n = len || 110;
  return plain.length > n ? plain.slice(0, n) + '…' : plain;
}

/* ---------- TOC 提取 ---------- */
function tocOf(html) {
  const re = /<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g;
  const out = []; let m;
  while ((m = re.exec(html))) {
    out.push({ level: Number(m[1]), id: m[2], text: m[3].replace(/<[^>]+>/g, '') });
  }
  return out;
}

/* ---------- 主入口 ---------- */
function render(mdText, playlist) {
  const html = marked.parse(parseMusicShortcode(mdText, playlist));
  return { html, toc: tocOf(html) };
}

module.exports = { render, excerptOf, tocOf, parseMusicShortcode };
