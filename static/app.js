// Hàm dùng chung để gọi API Backend và quản lý đăng nhập

function getToken() {
  return localStorage.getItem("ielts_token");
}

function getUser() {
  const raw = localStorage.getItem("ielts_user");
  return raw ? JSON.parse(raw) : null;
}

function saveAuth(token, user) {
  localStorage.setItem("ielts_token", token);
  localStorage.setItem("ielts_user", JSON.stringify(user));
}

function logout() {
  localStorage.removeItem("ielts_token");
  localStorage.removeItem("ielts_user");
  window.location.href = "/static/login.html";
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = "/static/login.html";
    return false;
  }
  return true;
}

async function apiFetch(url, options = {}) {
  const headers = options.headers || {};
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && !window.location.pathname.includes("login.html")) {
    logout();
    throw new Error("Phiên đăng nhập hết hạn");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Có lỗi xảy ra");
  }
  return data;
}

function renderNavbar(activePage = "") {
  const user = getUser();
  const nav = document.getElementById("navbar");
  if (!nav) return;

  if (!user) {
    nav.innerHTML = `
      <a href="/" class="brand">IELTS Speaking AI</a>
      <div class="nav-links">
        <a href="/static/login.html" class="btn btn-primary">Đăng nhập</a>
      </div>
    `;
    return;
  }

  const adminLink = user.is_admin
    ? `<a href="/static/admin.html" class="${activePage === "admin" ? "active" : ""}">Quản trị</a>`
    : "";

  nav.innerHTML = `
    <a href="/static/dashboard.html" class="brand">IELTS Speaking AI</a>
    <div class="nav-links">
      <a href="/static/dashboard.html" class="${activePage === "dashboard" ? "active" : ""}">Tổng quan</a>
      <a href="/static/practice.html" class="${activePage === "practice" ? "active" : ""}">Luyện thi</a>
      <a href="/static/history.html" class="${activePage === "history" ? "active" : ""}">Lịch sử</a>
      <a href="/static/profile.html" class="${activePage === "profile" ? "active" : ""}">Hồ sơ</a>
      ${adminLink}
      <span class="muted">(${user.full_name})</span>
      <button class="btn btn-outline" onclick="logout()">Đăng xuất</button>
    </div>
  `;
}
