"use client";

import React from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { Target, Menu, LogOut, ArrowRight, User, ShieldCheck } from "lucide-react";

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout } = useAuthStore();

  return (
    <header className="h-16 bg-[#a6192e] text-white sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 shadow-md">
      {/* Brand logo matching ielts.org */}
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

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-white/90">
          {!user?.is_admin ? (
            <>
              <Link href="/practice" className="hover:text-white transition">
                Phòng Luyện Thi
              </Link>
              <Link href="/dashboard" className="hover:text-white transition">
                Bảng Điểm Thí Sinh
              </Link>
              <Link href="/history" className="hover:text-white transition">
                Lịch Sử Bài Thi
              </Link>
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

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {isAuthenticated && user ? (
          <div className="flex items-center gap-3">
            {/* Target band indicator or Admin Role */}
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

            {/* User profile dropdown pill */}
            <Link
              href="/profile"
              className="flex items-center gap-2 pl-2 text-white hover:text-white/90 transition"
            >
              <div className="w-8 h-8 rounded-full bg-white text-[#a6192e] flex items-center justify-center text-xs font-black shadow-sm">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="hidden md:block text-xs font-semibold max-w-[100px] truncate">
                {user.full_name}
              </span>
            </Link>

            {/* Logout button */}
            <button
              onClick={logout}
              title="Đăng xuất"
              className="p-1.5 text-white/80 hover:text-white rounded hover:bg-white/10 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs font-semibold text-white/90 hover:text-white transition px-2 py-1"
            >
              Đăng nhập
            </Link>

            {/* Book a test style button from ielts.org */}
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
};
