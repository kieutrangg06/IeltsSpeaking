"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { ShieldAlert, ArrowLeft, Loader2, Lock } from "lucide-react";

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, initAuth, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && mounted) {
      router.replace("/admin/login");
    }
  }, [isLoading, isAuthenticated, mounted, router]);

  if (isLoading || !mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-gray-600">
        <Loader2 className="w-9 h-9 animate-spin text-[#a6192e] mb-3" />
        <p className="text-sm font-semibold tracking-wide">Đang xác thực quyền Quản trị viên...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // If user is authenticated but NOT an admin: Deny access!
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

          <h2 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
            Không Có Quyền Quản Trị!
          </h2>

          <p className="text-xs text-gray-600 leading-relaxed mb-6">
            Phân hệ này dành riêng cho <strong>Quản trị viên hệ thống</strong> (quản lý ngân hàng câu hỏi và dữ liệu thí sinh).
            Tài khoản hiện tại của bạn là <span className="font-semibold text-gray-800">Thí sinh ({user?.email})</span> và không được phép truy cập.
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

  // User is confirmed Admin -> Wrap in the exact same layout as candidate
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
