<div id="login-screen" class="screen active">
  <div class="login-box">
    <h1>🔐 后台登录</h1>
    <p class="login-sub">天穹博客 · 管理面板</p>
    <div class="form-group">
      <input type="text" id="login-user" placeholder="用户名" autocomplete="off">
    </div>
    <div class="form-group">
      <input type="password" id="login-pass" placeholder="密码" autocomplete="off">
    </div>
    <div class="form-group">
      <input type="password" id="login-token" placeholder="GitHub Token（仅本次会话，刷新即清除）" autocomplete="off">
    </div>
    <button id="login-btn" onclick="admin.login()">登 录</button>
    <p id="login-error" class="error-msg"></p>
    <p style="font-size:12px;color:#aaa;margin-top:10px;">Token 只存在当前页面内存中，不会写入代码或本地存储。</p>
  </div>
</div>
