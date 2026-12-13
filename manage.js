/* ============================================================
 *  天穹博客 · 伪后台（安全版：Token 运行时输入，不落代码）
 * ============================================================ */
const ADMIN_USER = 'anjs121701';
const ADMIN_PASS = 'Zz85515495';

const REPO_OWNER = 'firmament760';
const REPO_NAME  = 'firmament760.github.io';
const BRANCH     = 'main';
const ANNO_FILE  = 'announce.json';
/* ============================================================ */

let GH_TOKEN = localStorage.getItem('gh_token') || '';

/* ---------- 防 F12 / 右键（防君子版，仅在后台页面生效） ---------- */
(function () {
  document.addEventListener('contextmenu', e => {
    if (document.getElementById('admin-screen')?.classList.contains('active')) e.preventDefault();
  });
  document.addEventListener('keydown', e => {
    if (!document.getElementById('admin-screen')?.classList.contains('active')) return;
    if (e.key === 'F12') { e.preventDefault(); return; }
    if (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase())) e.preventDefault();
    if (e.ctrlKey && e.key.toLowerCase() === 'u') e.preventDefault();
  });
})();

/* ---------- GitHub API ---------- */
const apiBase = () => `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${ANNO_FILE}`;
const headers = () => ({
  'Authorization': `token ${GH_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'Content-Type': 'application/json'
});

function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin);
}

async function getFileSha() {
  // 没有 Token 就不发请求，避免 401 污染
  if (!GH_TOKEN) return null;
  const res = await fetch(apiBase() + '?ref=' + BRANCH, { headers: headers() });
  if (!res.ok) return null;
  const data = await res.json();
  return data.sha || null;
}

/* ---------- 后台逻辑 ---------- */
const admin = {
  login() {
    const u = document.getElementById('login-user').value.trim();
    const p = document.getElementById('login-pass').value.trim();
    const t = document.getElementById('login-token').value.trim();

    if (u !== ADMIN_USER || p !== ADMIN_PASS) {
      document.getElementById('login-error').textContent = '用户名或密码错误';
      return;
    }
    if (!t && !GH_TOKEN) {
      document.getElementById('login-error').textContent = '请输入 GitHub Token';
      return;
    }

    // 填了新 token 就更新，没填就用已有的
    if (t) {
      GH_TOKEN = t;
      localStorage.setItem('gh_token', t);
    }
    document.getElementById('login-error').textContent = '';
    this.showAdmin();
  },

  logout() {
    GH_TOKEN = '';
    localStorage.removeItem('gh_token');
    location.reload();
  },

  showAdmin() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('admin-screen').classList.add('active');
    document.getElementById('admin-welcome').textContent = '欢迎，' + ADMIN_USER;
    this.loadAnnounce();
  },

  switchTab(tab, btn) {
    document.querySelectorAll('.tab-panel').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    btn.classList.add('active');
  },

  async saveAnnounce() {
    if (!GH_TOKEN) return alert('Token 已失效，请退出重新登录');
    const title   = document.getElementById('anno-title').value.trim();
    const content = document.getElementById('anno-content').value.trim();
    const pin     = document.getElementById('anno-pin').checked;
    if (!title && !content) return alert('标题和内容至少填一个');

    const btn = document.getElementById('anno-btn');
    btn.disabled = true;
    btn.textContent = '发布中…';

    try {
      const anno = { title, content, pin, time: new Date().toISOString() };
      const body = {
        message: 'chore: 更新站点公告',
        content: b64(JSON.stringify(anno, null, 2)),
        branch: BRANCH
      };
      const sha = await getFileSha();
      if (sha) body.sha = sha;

      const res = await fetch(apiBase(), { method: 'PUT', headers: headers(), body: JSON.stringify(body) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        // 401 特殊处理，提示重新登录
        if (res.status === 401) throw new Error('Token 无效或已过期，请退出重新登录');
        throw new Error(err.message || res.status);
      }
      alert('✅ 已发布！等 GitHub Actions 构建完（约1分钟）首页即可看到');
      document.getElementById('anno-title').value = '';
      document.getElementById('anno-content').value = '';
      document.getElementById('anno-pin').checked = false;
      setTimeout(() => this.loadAnnounce(), 1500);
    } catch (e) {
      alert('❌ 发布失败：' + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '📢 发布公告';
    }
  },

  async clearAnnounce() {
    if (!GH_TOKEN) return alert('Token 已失效，请退出重新登录');
    if (!confirm('确定清除公告？')) return;
    try {
      const sha = await getFileSha();
      if (!sha) return alert('当前没有公告');
      await fetch(apiBase(), {
        method: 'DELETE',
        headers: headers(),
        body: JSON.stringify({ message: 'chore: 清除站点公告', sha, branch: BRANCH })
      });
      document.getElementById('anno-preview').innerHTML = '<p style="color:#999">暂无公告</p>';
      alert('✅ 已清除');
    } catch (e) {
      alert('❌ 失败：' + e.message);
    }
  },

  async loadAnnounce() {
    const box = document.getElementById('anno-preview');
    if (!box) return;
    try {
      // 用绝对路径，避免子页面路径问题
      const res = await fetch('/' + ANNO_FILE + '?t=' + Date.now());
      if (!res.ok) { box.innerHTML = '<p style="color:#999">暂无公告</p>'; return; }
      const a = await res.json();
      if (!a.title && !a.content) { box.innerHTML = '<p style="color:#999">暂无公告</p>'; return; }
      box.innerHTML =
        '<h4>' + (a.pin ? '📌 ' : '') + (a.title || '(无标题)') + '</h4>' +
        '<p>' + String(a.content).replace(/\n/g, '<br>') + '</p>' +
        '<p style="font-size:12px;color:#bbb;margin-top:6px;">' + new Date(a.time).toLocaleString('zh-CN') + '</p>';
    } catch (e) {
      box.innerHTML = '<p style="color:#999">读取失败</p>';
    }
  }
};

/* ---------- 启动 ---------- */
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-user').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-pass').focus();
  });
  document.getElementById('login-pass').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-token').focus();
  });
  document.getElementById('login-token').addEventListener('keydown', e => {
    if (e.key === 'Enter') admin.login();
  });

  // 有 Token 且 Token 非空 → 直接进后台（刷新不丢）
  // 没有 Token → 留在登录页
  if (GH_TOKEN) {
    admin.showAdmin();
  }
});
