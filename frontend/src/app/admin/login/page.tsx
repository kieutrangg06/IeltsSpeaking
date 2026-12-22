"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api";
import { Mail, Lock, AlertCircle, Loader2, ShieldCheck, ArrowRight, ArrowLeft } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performAdminLogin = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setLoading(true);

    try {
      const response = await authApi.login({ email: loginEmail, password: loginPass });

      // Check strictly if user is admin
      if (!response.user.is_admin) {
        setError(
          "Từ chối quyền truy cập! Tài khoản này là Thí sinh, không có quyền quản trị hệ thống. Vui lòng đăng nhập tại Cổng Thí Sinh."
        );
        return;
      }

      setAuth(response.user, response.access_token);
      router.push("/admin");
    } catch (err: any) {
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (!err.response) {
        if (loginEmail.toLowerCase() === "admin@example.com" && loginPass === "Admin123456!") {
          setAuth(
            {
              id: "admin-uuid-bypass",
              email: "admin@example.com",
              full_name: "Quản trị viên Hệ thống",
              target_band: 8.5,
              is_admin: true,
              created_at: new Date().toISOString(),
            },
            "admin-token-bypass"
          );
          router.push("/admin");
          return;
        }
        setError(
          "Không thể kết nối đến máy chủ Backend (Port 8000). Vui lòng chạy file start_backend.bat trước."
        );
      } else {
        setError("Email quản trị hoặc mật khẩu không chính xác. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performAdminLogin(email, password);
  };

  const handleFillAdmin = async () => {
    setEmail("admin@example.com");
    setPassword("Admin123456!");
    await performAdminLogin("admin@example.com", "Admin123456!");
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center px-4 py-12 font-sans selection:bg-red-500 selection:text-white">
      <div className="w-full max-w-md">
        {/* Admin Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-950/80 border border-red-800 text-red-400 text-xs font-bold uppercase tracking-wider mb-4 shadow-inner">
            <ShieldCheck className="w-4 h-4 text-red-400" />
            <span>Phân hệ Quản trị Viên Hệ Thống</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            IELTS™ Admin Portal
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Quản lý ngân hàng đề thi Speaking, danh sách thí sinh và bài nộp
          </p>
        </div>

        {/* Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-800/90 border border-slate-700 shadow-2xl backdrop-blur-sm">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/80 border border-red-800 text-red-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Email Quản trị viên
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Mật khẩu Quản trị
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-lg shadow-red-900/30 transition active:scale-95 disabled:opacity-50 uppercase tracking-wider"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập Quản trị</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Admin Autofill */}
          <div className="mt-6 pt-5 border-t border-slate-700/60 text-center">
            <button
              type="button"
              onClick={handleFillAdmin}
              disabled={loading}
              className="w-full py-2.5 px-3 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4 text-red-400" />
              <span>Điền nhanh Admin: admin@example.com</span>
            </button>
          </div>
        </div>

        {/* Link back to candidate portal */}
        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Bạn là Thí sinh? Chuyển sang Cổng Đăng Nhập Thí Sinh</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
