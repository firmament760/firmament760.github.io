// ========== 账号密码（明文写死） ==========
const ADMIN_USER = 'anjs121701';
const ADMIN_PASS = 'Zz85515495'; // ← 改成你自己的密码

// ========== 防 F12 / 右键 / 开发者工具 ==========
(function () {
  // 禁右键
  document.addEventListener('contextmenu', e => e.preventDefault());
  // 禁 F12 / Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+U
  document.addEventListener('keydown', e => {
    if (e.key === 'F12') e.preventDefault();
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) e.preventDefault();
    if (e.ctrlKey && e.key === 'u') e.preventDefault();
  });
  // 检测 DevTools（尺寸法）
  let devtoolsOpen = false;
  setInterval(() => {
    if (window.outerWidth - window.innerWidth > 160 || window.outerHeight - window.innerHeight > 160) {
      if (!devtoolsOpen) {
        devtoolsOpen = true;
        document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;font-size:24px;color:#e74c3c;">🚫 禁止打开开发者工具</div>';
      }
    }
  }, 500);
})();

// ========== 后台逻辑 ==========
const admin = {
  login() {
    const u = document.getElementById('login-user').value.trim();
    const p = document.getElementById('login-pass').value.trim();
    if (u === ADMIN_USER && p === ADMIN_PASS) {
      sessionStorage.setItem('admin_logged', '1');
      this.showAdmin();
    } else {
      document.getElementById('login-error').textContent = '用户名或密码错误';
    }
  },

  logout() {
    sessionStorage.removeItem('admin_logged');
    location.reload();
  },

  showAdmin() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('admin-screen').classList.add('active');
    document.getElementById('admin-welcome').textContent = `欢迎，${ADMIN_USER}`;
    this.loadAnnounce();
  },

  switchTab(tab) {
    document.querySelectorAll('.tab-panel').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    event.target.classList.add('active');
  },

  // ---- 公告 ----
  saveAnnounce() {
    const title = document.getElementById('anno-title').value.trim();
    const content = document.getElementById('anno-content').value.trim();
    const pin = document.getElementById('anno-pin').checked;
    if (!title && !content) return alert('标题和内容至少填一个');
    const anno = { title, content, pin, time: new Date().toLocaleString('zh-CN') };
    localStorage.setItem('site_announce', JSON.stringify(anno));
    alert('✅ 公告已发布！（存储在浏览器本地）');
    this.loadAnnounce();
    document.getElementById('anno-title').value = '';
    document.getElementById('anno-content').value = '';
    document.getElementById('anno-pin').checked = false;
  },

  clearAnnounce() {
    if (!confirm('确定清空公告？')) return;
    localStorage.removeItem('site_announce');
    this.loadAnnounce();
  },

  loadAnnounce() {
    const anno = JSON.parse(localStorage.getItem('site_announce') || 'null');
    const box = document.getElementById('anno-preview');
    if (!anno) {
      box.innerHTML = '<p style="color:#999;">暂无公告</p>';
    } else {
      box.innerHTML = `
        <h4>${anno.pin ? '📌 ' : ''}${anno.title || '(无标题)'}</h4>
        <p>${anno.content.replace(/\n/g, '<br>')}</p>
        <p style="font-size:12px;color:#bbb;margin-top:6px;">${anno.time}</p>
      `;
    }
  }
};

// 回车登录
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') admin.login(); });
  document.getElementById('login-user').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('login-pass').focus(); });
  if (sessionStorage.getItem('admin_logged') === '1') admin.showAdmin();
});
