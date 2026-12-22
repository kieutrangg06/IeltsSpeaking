// Gộp chung 4 thành phần giao diện & bảo mật: Header (thanh đỏ trên), Sidebar (menu trái), AuthGuard (chặn chưa đăng nhập), AdminGuard (chặn 403)
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  ArrowLeft,
  ArrowRight,
  History as HistoryIcon,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Target,
  User,
} from "lucide-react";

// Thanh điều hướng trên cùng (hiển thị logo, menu, mục tiêu Band và nút đăng xuất)
export function Header({ onToggleSidebar }) {
  const { user, isAuthenticated, logout } = useAuthStore();

  return (
    <header className="h-16 bg-[#a6192e] text-white sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 shadow-md">
      <div className="flex items-center gap-6">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="md:hidden p-1.5 text-white/90 hover:text-white rounded hover:bg-white/10 transition"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <Link
          href={isAuthenticated ? (user?.is_admin ? "/admin" : "/dashboard") : "/"}
          className="flex items-center gap-2 group"
        >
          <span className="font-extrabold text-white text-2xl tracking-tight uppercase">
            IELTS<span className="text-xs font-normal align-super ml-0.5 opacity-80">™</span>
          </span>
          <span className="hidden sm:inline-block h-5 w-px bg-white/30 ml-1" />
          <span className="hidden sm:inline-block text-xs font-semibold uppercase tracking-wider text-white/90">
            Speaking Practice
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-white/90">
          {!user?.is_admin ? (
            <>
              <Link href="/practice" className="hover:text-white transition">Phòng Luyện Thi</Link>
              <Link href="/dashboard" className="hover:text-white transition">Bảng Điểm Thí Sinh</Link>
              <Link href="/history" className="hover:text-white transition">Lịch Sử Bài Thi</Link>
            </>
          ) : (
            <Link
              href="/admin"
              className="hover:text-white transition bg-black/25 border border-white/30 px-3 py-1 rounded text-amber-200 font-bold flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>Bảng Quản Trị Hệ Thống</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {isAuthenticated && user ? (
          <div className="flex items-center gap-3">
            {!user.is_admin ? (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded bg-[#871223] border border-white/20 text-xs">
                <Target className="w-3.5 h-3.5 text-white" />
                <span className="text-white/80">Mục tiêu:</span>
                <span className="font-bold text-white">Band {user.target_band?.toFixed(1) || "6.5"}</span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded bg-black/25 border border-amber-300/40 text-xs text-amber-200 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Quản trị viên</span>
              </div>
            )}

            <Link href="/profile" className="flex items-center gap-2 pl-2 text-white hover:text-white/90 transition">
              <div className="w-8 h-8 rounded-full bg-white text-[#a6192e] flex items-center justify-center text-xs font-black shadow-sm">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="hidden md:block text-xs font-semibold max-w-[100px] truncate">{user.full_name}</span>
            </Link>

            <button onClick={logout} title="Đăng xuất" className="p-1.5 text-white/80 hover:text-white rounded hover:bg-white/10 transition">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-xs font-semibold text-white/90 hover:text-white transition px-2 py-1">
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#a6192e] bg-white hover:bg-gray-100 rounded transition shadow-sm uppercase tracking-wide"
            >
              <span>Vào thi ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

// Thanh menu bên trái (tự đổi danh mục theo vai trò Thí sinh hoặc Admin)
export function Sidebar({ isOpen = false, onClose }) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const navigation = user?.is_admin
    ? [
        { name: "Tổng quan Quản trị", href: "/admin", icon: LayoutDashboard },
        { name: "Hồ sơ quản trị", href: "/profile", icon: User },
      ]
    : [
        { name: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
        { name: "Phòng luyện nói", href: "/practice", icon: Mic },
        { name: "Lịch sử bài thi", href: "/history", icon: HistoryIcon },
        { name: "Hồ sơ thí sinh", href: "/profile", icon: User },
      ];

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onClose} />}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          <div className="h-16 flex items-center gap-2.5 px-6 border-b border-[#871223] bg-[#a6192e] text-white">
            <span className="font-extrabold text-xl tracking-tight uppercase">
              IELTS<span className="text-[10px] font-normal align-super opacity-80">™</span>
            </span>
            <span className="h-4 w-px bg-white/30" />
            <span className="text-xs font-semibold uppercase tracking-wider text-white/90">Exam Room</span>
          </div>

          <div className="px-3 py-6 space-y-1">
            <p className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Danh mục chính</p>
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-[#fdf2f2] text-[#a6192e] border-l-4 border-[#a6192e]"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-[#a6192e]" : "text-gray-400"}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 bg-gray-50">
          {user && (
            <div className="mb-3 p-3 rounded-lg bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 font-medium">{user.is_admin ? "Vai trò" : "Mục tiêu"}</span>
                <span className="text-xs font-bold text-[#a6192e] flex items-center gap-1">
                  {user.is_admin ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#a6192e]" />
                      <span>Quản trị viên</span>
                    </>
                  ) : (
                    <>
                      <Target className="w-3.5 h-3.5" /> Band {user.target_band?.toFixed(1) || "6.5"}
                    </>
                  )}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={() => {
              logout();
              if (onClose) onClose();
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-gray-700 hover:text-[#a6192e] hover:bg-[#fdf2f2] border border-gray-200 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}

// Lớp bảo vệ trang Thí sinh: chưa đăng nhập thì tự chuyển về /login
export function AuthGuard({ children }) {
  const router = useRouter();
  const { isAuthenticated, isLoading, initAuth } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Kiểm tra token với Backend khi vào trang
  useEffect(() => { initAuth(); }, [initAuth]);
  // Nếu chưa đăng nhập -> đẩy về trang /login
  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-gray-600">
        <Loader2 className="w-9 h-9 animate-spin text-red-600 mb-3" />
        <p className="text-sm font-semibold">Đang tải dữ liệu...</p>
      </div>
    );
  }
  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

// Lớp bảo vệ trang Admin (Lớp 1 ở Frontend): chặn nếu chưa đăng nhập hoặc is_admin === false (hiện 403)
export function AdminGuard({ children }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, initAuth, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Đánh dấu đã mount ở Client (tránh lỗi Hydration) và xác thực lại token
  useEffect(() => {
    setMounted(true);
    initAuth();
  }, [initAuth]);

  // Chưa đăng nhập -> đẩy về trang đăng nhập Admin
  useEffect(() => {
    if (!isLoading && !isAuthenticated && mounted) router.replace("/admin/login");
  }, [isLoading, isAuthenticated, mounted, router]);

  if (isLoading || !mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-gray-600">
        <Loader2 className="w-9 h-9 animate-spin text-[#a6192e] mb-3" />
        <p className="text-sm font-semibold tracking-wide">Đang xác thực quyền Quản trị viên...</p>
      </div>
    );
  }
  if (!isAuthenticated) return null;

  if (!user?.is_admin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 shadow-xl p-8 text-center animate-fadeIn">
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <span className="inline-block px-3 py-1 rounded-full bg-red-50 text-red-600 border border-red-200 text-xs font-bold uppercase tracking-wider mb-3">
            403 - Quyền truy cập bị từ chối
          </span>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight mb-2">Không Có Quyền Quản Trị!</h2>
          <p className="text-xs text-gray-600 leading-relaxed mb-6">
            Phân hệ này dành riêng cho <strong>Quản trị viên hệ thống</strong>. Tài khoản hiện tại của bạn là{" "}
            <span className="font-semibold text-gray-800">Thí sinh ({user?.email})</span> và không được phép truy cập.
          </p>
          <div className="space-y-3">
            <Link
              href="/dashboard"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-xs uppercase tracking-wide transition shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay về Bảng điểm Thí sinh</span>
            </Link>
            <button
              onClick={() => {
                logout();
                router.push("/admin/login");
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wide transition"
            >
              <Lock className="w-4 h-4" />
              <span>Đăng nhập bằng tài khoản Quản trị</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
