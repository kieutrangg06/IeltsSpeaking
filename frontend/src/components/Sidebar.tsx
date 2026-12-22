"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  LayoutDashboard,
  Mic,
  History as HistoryIcon,
  User,
  LogOut,
  Target,
  ShieldCheck,
  ShieldAlert,
  BookOpen,
} from "lucide-react";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const candidateNavigation = [
    { name: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
    { name: "Phòng luyện nói", href: "/practice", icon: Mic },
    { name: "Lịch sử bài thi", href: "/history", icon: HistoryIcon },
    { name: "Hồ sơ thí sinh", href: "/profile", icon: User },
  ];

  const adminNavigation = [
    { name: "Tổng quan Quản trị", href: "/admin", icon: LayoutDashboard },
    { name: "Hồ sơ quản trị", href: "/profile", icon: User },
  ];

  const navigation = user?.is_admin ? adminNavigation : candidateNavigation;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo */}
          <div className="h-16 flex items-center gap-2.5 px-6 border-b border-[#871223] bg-[#a6192e] text-white">
            <span className="font-extrabold text-xl tracking-tight uppercase">
              IELTS<span className="text-[10px] font-normal align-super opacity-80">™</span>
            </span>
            <span className="h-4 w-px bg-white/30" />
            <span className="text-xs font-semibold uppercase tracking-wider text-white/90">
              Exam Room
            </span>
          </div>

          {/* Navigation */}
          <div className="px-3 py-6 space-y-1">
            <p className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
              Danh mục chính
            </p>
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname?.startsWith(item.href));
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
                  <Icon
                    className={`w-4 h-4 ${isActive ? "text-[#a6192e]" : "text-gray-400"}`}
                  />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          {user && (
            <div className="mb-3 p-3 rounded-lg bg-white border border-gray-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 font-medium">
                  {user.is_admin ? "Vai trò" : "Mục tiêu"}
                </span>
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
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
};
