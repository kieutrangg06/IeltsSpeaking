// Trang đăng ký tài khoản Thí sinh mới (/register) — gọi authApi.register
"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api";
import { Mail, Lock, User as UserIcon, AlertCircle, Loader2, ArrowRight, Eye, EyeOff } from "lucide-react";
export default function RegisterPage() {
    const router = useRouter();
    const { setAuth } = useAuthStore();
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    // Kiểm tra mật khẩu >= 6 ký tự, gọi API đăng ký rồi tự đăng nhập vào /dashboard
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (password.length < 6) {
            setError("Mật khẩu phải có độ dài tối thiểu 6 ký tự.");
            return;
        }
        setLoading(true);
        try {
            const response = await authApi.register({
                full_name: fullName,
                email,
                password,
            });
            setAuth(response.user, response.access_token);
            router.push("/dashboard");
        }
        catch (err) {
            const msg = err.response?.data?.detail || "Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.";
            setError(msg);
        }
        finally {
            setLoading(false);
        }
    };
    return (<div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12 font-sans">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 mb-3 group">
            <span className="font-extrabold text-[#a6192e] text-3xl tracking-tight uppercase">
              IELTS<span className="text-sm font-normal align-super ml-0.5 opacity-80">™</span>
            </span>
            <span className="h-6 w-px bg-gray-300 ml-1"/>
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Exam Practice
            </span>
          </Link>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Tạo tài khoản thí sinh</h2>
          <p className="text-xs text-gray-500 mt-1">Đăng ký để bắt đầu quá trình luyện thi và lưu hồ sơ tiến bộ</p>
        </div>

        {/* Card */}
        <div className="p-6 sm:p-8 rounded-xl bg-white border border-gray-200 shadow-sm">
          {error && (<div className="mb-5 p-3.5 rounded bg-[#fdf2f2] border border-[#fecaca] text-[#a6192e] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#a6192e]"/>
              <span>{error}</span>
            </div>)}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Họ và tên thí sinh
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3"/>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nguyễn Văn A" className="w-full pl-10 pr-4 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"/>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3"/>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full pl-10 pr-4 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"/>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Mật khẩu (tối thiểu 6 ký tự)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3"/>
                <input type={showPassword ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-10 pr-10 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"/>
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600" aria-label="Ẩn/hiện mật khẩu">
                  {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-sm shadow-sm transition active:scale-95 disabled:opacity-50 uppercase tracking-wide">
              {loading ? (<>
                  <Loader2 className="w-4 h-4 animate-spin"/>
                  <span>Đang khởi tạo tài khoản...</span>
                </>) : (<>
                  <span>Đăng ký tài khoản</span>
                  <ArrowRight className="w-4 h-4"/>
                </>)}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-500 mt-5">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-semibold text-[#a6192e] hover:underline">
            Đăng nhập tại đây
          </Link>
        </p>
      </div>
    </div>);
}
