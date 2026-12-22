// Dùng chung cho toàn bộ giao diện (Auth, API Fetch, Header & Sidebar chuẩn IELTS)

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
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && !window.location.pathname.includes("login")) {
    logout();
    throw new Error("Phiên đăng nhập hết hạn");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Có lỗi xảy ra");
  return data;
}

function toggleMobileSidebar() {
  const sb = document.getElementById("app-sidebar");
  const bd = document.getElementById("sidebar-backdrop");
  if (!sb || !bd) return;
  sb.classList.toggle("-translate-x-full");
  bd.classList.toggle("hidden");
}

function renderAppShell(activeKey) {
  const user = getUser();
  const sidebarEl = document.getElementById("sidebar-container");
  const headerEl = document.getElementById("header-container");

  const isAdmin = user && user.is_admin;
  const navItems = isAdmin
    ? [
        { key: "admin", name: "Tổng quan Quản trị", href: "/static/admin.html", icon: "layout-dashboard" },
        { key: "profile", name: "Hồ sơ quản trị", href: "/static/profile.html", icon: "user" },
      ]
    : [
        { key: "dashboard", name: "Tổng quan", href: "/static/dashboard.html", icon: "layout-dashboard" },
        { key: "practice", name: "Phòng luyện nói", href: "/static/practice.html", icon: "mic" },
        { key: "history", name: "Lịch sử bài thi", href: "/static/history.html", icon: "history" },
        { key: "profile", name: "Hồ sơ thí sinh", href: "/static/profile.html", icon: "user" },
      ];

  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <div id="sidebar-backdrop" onclick="toggleMobileSidebar()" class="fixed inset-0 z-40 bg-black/40 hidden md:hidden"></div>
      <aside id="app-sidebar" class="fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 ease-in-out -translate-x-full md:translate-x-0">
        <div>
          <div class="h-16 flex items-center gap-2.5 px-6 border-b border-[#871223] bg-[#a6192e] text-white">
            <span class="font-extrabold text-xl tracking-tight uppercase">IELTS<span class="text-[10px] font-normal align-super opacity-80">™</span></span>
            <span class="h-4 w-px bg-white/30"></span>
            <span class="text-xs font-semibold uppercase tracking-wider text-white/90">Exam Room</span>
          </div>
          <div class="px-3 py-6 space-y-1">
            <p class="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Danh mục chính</p>
            ${navItems.map(item => {
              const active = item.key === activeKey;
              return `
                <a href="${item.href}" class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  active ? "bg-[#fdf2f2] text-[#a6192e] border-l-4 border-[#a6192e]" : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }">
                  <i data-lucide="${item.icon}" class="w-4 h-4 ${active ? "text-[#a6192e]" : "text-gray-400"}"></i>
                  ${item.name}
                </a>
              `;
            }).join("")}
          </div>
        </div>
        <div class="p-4 border-t border-gray-200 bg-gray-50">
          ${user ? `
            <div class="mb-3 p-3 rounded-lg bg-white border border-gray-200">
              <div class="flex items-center justify-between">
                <span class="text-xs text-gray-500 font-medium">${isAdmin ? "Vai trò" : "Mục tiêu"}</span>
                <span class="text-xs font-bold text-[#a6192e] flex items-center gap-1">
                  ${isAdmin
                    ? `<i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Quản trị viên`
                    : `<i data-lucide="target" class="w-3.5 h-3.5"></i> Band ${Number(user.target_band || 6.5).toFixed(1)}`
                  }
                </span>
              </div>
            </div>
          ` : ""}
          <button onclick="logout()" class="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 hover:text-[#a6192e] hover:bg-[#fdf2f2] border border-gray-200 transition">
            <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Đăng xuất
          </button>
        </div>
      </aside>
    `;
  }

  if (headerEl) {
    headerEl.innerHTML = `
      <header class="h-16 bg-[#a6192e] text-white sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 shadow-md">
        <div class="flex items-center gap-6">
          <button onclick="toggleMobileSidebar()" class="md:hidden p-1.5 text-white/90 hover:text-white rounded hover:bg-white/10 transition">
            <i data-lucide="menu" class="w-5 h-5"></i>
          </button>
          <a href="${isAdmin ? "/static/admin.html" : "/static/dashboard.html"}" class="flex items-center gap-2 md:hidden">
            <span class="font-extrabold text-white text-xl tracking-tight uppercase">IELTS<span class="text-xs font-normal align-super ml-0.5 opacity-80">™</span></span>
          </a>
          <nav class="hidden lg:flex items-center gap-6 text-xs font-semibold text-white/90">
            ${!isAdmin ? `
              <a href="/static/practice.html" class="hover:text-white transition">Phòng Luyện Thi</a>
              <a href="/static/dashboard.html" class="hover:text-white transition">Bảng Điểm Thí Sinh</a>
              <a href="/static/history.html" class="hover:text-white transition">Lịch Sử Bài Thi</a>
            ` : `
              <a href="/static/admin.html" class="bg-black/25 border border-white/30 px-3 py-1 rounded text-amber-200 font-bold flex items-center gap-1.5">
                <i data-lucide="shield-check" class="w-3.5 h-3.5 text-amber-300"></i>
                <span>Bảng Quản Trị Hệ Thống</span>
              </a>
            `}
          </nav>
        </div>
        <div class="flex items-center gap-3">
          ${user ? `
            ${!isAdmin ? `
              <div class="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded bg-[#871223] border border-white/20 text-xs">
                <i data-lucide="target" class="w-3.5 h-3.5"></i>
                <span class="text-white/80">Mục tiêu:</span>
                <span class="font-bold">Band ${Number(user.target_band || 6.5).toFixed(1)}</span>
              </div>
            ` : `
              <div class="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded bg-black/25 border border-amber-300/40 text-xs text-amber-200 font-semibold">
                <i data-lucide="shield-check" class="w-3.5 h-3.5 text-amber-300"></i>
                <span>Quản trị viên</span>
              </div>
            `}
            <a href="/static/profile.html" class="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 transition text-xs font-semibold">
              <i data-lucide="user" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">${user.full_name}</span>
            </a>
          ` : ""}
        </div>
      </header>
    `;
  }

  if (window.lucide) window.lucide.createIcons();
}
