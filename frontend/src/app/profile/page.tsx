"use client";

import React, { useState, useEffect } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuthStore } from "@/store/authStore";
import { profileApi } from "@/lib/api";
import {
  User as UserIcon,
  Mail,
  Target,
  CheckCircle,
  AlertCircle,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [targetBand, setTargetBand] = useState<number>(6.5);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setTargetBand(user.target_band);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);
    setLoading(true);

    try {
      const updated = await profileApi.updateProfile({
        full_name: fullName,
        target_band: targetBand,
      });
      updateUser(updated);
      setSuccessMessage("Hồ sơ thí sinh và mục tiêu Band điểm đã được cập nhật thành công!");
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || "Cập nhật hồ sơ thất bại. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  const targetBandOptions = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];

  return (
    <AuthGuard>
      <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn pb-12 font-sans">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            {user?.is_admin ? "Hồ Sơ Quản Trị Viên" : "Thông Tin Thí Sinh & Mục Tiêu"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            {user?.is_admin
              ? "Quản lý thông tin tài khoản Quản trị hệ thống IELTS Speaking AI."
              : "Điều chỉnh tên hiển thị và đặt mục tiêu điểm số IELTS Speaking mong muốn."}
          </p>
        </div>

        {/* Feedback Alerts */}
        {successMessage && (
          <div className="p-3.5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-green-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#a6192e]" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Profile Card */}
        <div className="p-6 sm:p-7 rounded-xl bg-white border border-gray-200 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email (Readonly) */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Địa chỉ Email đã đăng ký
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full pl-10 pr-4 py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-500 cursor-not-allowed"
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">Email được dùng làm mã định danh tài khoản và không thể thay đổi.</p>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Họ và tên thí sinh
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Họ và tên của bạn"
                  className="w-full pl-10 pr-4 py-2 rounded border border-gray-300 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#a6192e] focus:ring-1 focus:ring-[#a6192e] transition"
                />
              </div>
            </div>

            {/* Target Band for Candidate or Role Badge for Admin */}
            {!user?.is_admin ? (
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Mục tiêu IELTS Speaking Band
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {targetBandOptions.map((band) => {
                    const selected = targetBand === band;
                    return (
                      <button
                        type="button"
                        key={band}
                        onClick={() => setTargetBand(band)}
                        className={`py-2 rounded text-xs font-bold transition flex flex-col items-center justify-center ${
                          selected
                            ? "bg-[#a6192e] text-white shadow-sm"
                            : "bg-white border border-gray-200 text-gray-700 hover:border-[#a6192e]"
                        }`}
                      >
                        <Target className="w-3 h-3 mb-0.5 opacity-70" />
                        <span>{band.toFixed(1)}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-gray-500 mt-2">
                  Mục tiêu này sẽ xuất hiện trên trang Dashboard để theo dõi khoảng cách tiến bộ của bạn.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-red-900">Vai trò: Quản trị viên Toàn quyền (Super Admin)</h4>
                  <p className="text-xs text-red-700 mt-0.5">
                    Tài khoản có quyền quản trị toàn diện hệ thống: quản lý ngân hàng câu hỏi đề thi, giám sát học viên và bài thi nộp lên hệ thống.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#a6192e] hover:bg-[#871223] text-white font-bold text-xs shadow-sm transition active:scale-95 disabled:opacity-50 uppercase tracking-wide"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu thay đổi</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AuthGuard>
  );
}
