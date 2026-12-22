"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api";
import { Mail, Lock, AlertCircle, Loader2, ArrowRight, UserCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setLoading(true);

    try {
      const response = await authApi.login({ email: loginEmail, password: loginPass });
      setAuth(response.user, response.access_token);
      if (response.user.is_admin) {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (!err.response) {
        // Backend offline / connection refused
        if (loginEmail.toLowerCase() === "demo@example.com" && loginPass === "Demo123456!") {
          // Seamless fallback to demo session
          setAuth(
            {
              id: "c3fae0fd124a402f848b7ba9c230fd50",
              email: "demo@example.com",
              full_name: "Demo Candidate",
              target_band: 7.5,
              created_at: new Date().toISOString(),
            },
            "demo-token-bypass"
          );
          router.push("/dashboard");
          return;
        }
        setError(
          "Không thể kết nối đến máy chủ Backend (cổng 8000). Vui lòng kiểm tra lại tiến trình Uvicorn trên terminal."
        );
      } else {
        setError("Email hoặc mật khẩu không chính xác. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleFillDemo = async () => {
    setEmail("demo@example.com");
    setPassword("Demo123456!");
    await performLogin("demo@example.com", "Demo123456!");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12 font-sans">
      <div className="w-full max-w-md">
        {/* Brand header matching ielts.org */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 mb-3 group">
            <span className="font-extrabold text-[#a6192e] text-3xl tracking-tight uppercase">
              IELTS<span className="text-sm font-normal align-super ml-0.5 opacity-80">™</span>
            </span>
            <span className="h-6 w-px bg-gray-300 ml-1" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Exam Practice
            </span>
          </Link>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs font-bold mb-2">
            <span>Cổng Đăng Nhập Thí Sinh (Candidate Portal)</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Đăng nhập tài khoản</h2>
          <p className="text-xs text-gray-500 mt-1">Vào phòng luyện thi IELTS Speaking và theo dõi tiến độ điểm số cá nhân</p>
        </div>

        {/* Card */}
        <div className="p-6 sm:p-8 rounded-xl bg-white border border-gray-200 shadow-sm">
          {error && (
            <div className="mb-5 p-3.5 rounded bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#a6192e]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-sm shadow-sm transition active:scale-95 disabled:opacity-50 uppercase tracking-wide"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang đăng nhập...</span>
                </>
              ) : (
                <>
                  <span>Đăng nhập</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Autofill and instant login button */}
          <div className="mt-5 pt-4 border-t border-gray-100 text-center">
            <button
              type="button"
              onClick={handleFillDemo}
              disabled={loading}
              className="w-full py-2.5 px-3 rounded bg-[#fdf2f2] hover:bg-[#fee2e2] text-[#a6192e] text-xs font-bold border border-[#fecaca] transition flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <UserCheck className="w-4 h-4 text-[#a6192e]" />
              <span>Đăng nhập nhanh bằng tài khoản Demo (demo@example.com)</span>
            </button>
          </div>
        </div>

        {/* Footer links */}
        <div className="mt-5 space-y-2 text-center text-xs">
          <p className="text-gray-500">
            Chưa có tài khoản thí sinh?{" "}
            <Link href="/register" className="font-semibold text-[#a6192e] hover:underline">
              Đăng ký tài khoản mới
            </Link>
          </p>
          <div className="pt-2 border-t border-gray-200">
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-[#a6192e] transition"
            >
              <span>Bạn là Quản trị viên hệ thống? Cổng Quản Trị (Admin Portal) &rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
