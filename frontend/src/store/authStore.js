// Quản lý trạng thái đăng nhập bằng React useState + localStorage (không dùng Zustand)
"use client";

import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";

// Tên sự kiện tùy chỉnh để đồng bộ trạng thái đăng nhập giữa các component (Header, Sidebar...)
const AUTH_EVENT = "ielts_auth_change";

// Đọc thông tin user và JWT token đã lưu trong localStorage của trình duyệt
function readStoredAuth() {
  if (typeof window === "undefined") {
    return { user: null, token: null, isAuthenticated: false };
  }
  const token = localStorage.getItem("ielts_ai_token");
  const userStr = localStorage.getItem("ielts_ai_user");
  let user = null;
  if (userStr) {
    try { user = JSON.parse(userStr); } catch {}
  }
  return { user, token, isAuthenticated: Boolean(token) };
}

export function useAuthStore() {
  // Luôn khởi tạo rỗng để khớp giữa Server (SSR) và Client lúc mới tải trang, tránh lỗi Hydration
  const [state, setState] = useState({ user: null, token: null, isLoading: true, isAuthenticated: false });

  // Đồng bộ trạng thái đăng nhập từ localStorage khi mở trang và khi có sự kiện AUTH_EVENT
  useEffect(() => {
    const sync = () => setState({ ...readStoredAuth(), isLoading: false });
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  // Lưu user & token vào localStorage khi đăng nhập / đăng ký thành công
  const setAuth = useCallback((user, token) => {
    localStorage.setItem("ielts_ai_token", token);
    localStorage.setItem("ielts_ai_user", JSON.stringify(user));
    setState({ user, token, isAuthenticated: true, isLoading: false });
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  // Cập nhật thông tin user trong localStorage sau khi sửa hồ sơ
  const updateUser = useCallback((updatedFields) => {
    const current = readStoredAuth().user;
    if (current) {
      const newUser = { ...current, ...updatedFields };
      localStorage.setItem("ielts_ai_user", JSON.stringify(newUser));
      setState((prev) => ({ ...prev, user: newUser }));
      window.dispatchEvent(new Event(AUTH_EVENT));
    }
  }, []);

  // Đăng xuất: xóa token và thông tin user khỏi localStorage
  const logout = useCallback(() => {
    localStorage.removeItem("ielts_ai_token");
    localStorage.removeItem("ielts_ai_user");
    setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  // Gọi API /auth/me để xác thực lại token còn hợp lệ với Backend hay không
  const initAuth = useCallback(async () => {
    const { token, user } = readStoredAuth();
    if (!token) {
      setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
      return;
    }
    try {
      const me = await authApi.getMe();
      localStorage.setItem("ielts_ai_user", JSON.stringify(me));
      setState({ user: me, token, isAuthenticated: true, isLoading: false });
    } catch (err) {
      if (err?.response?.status === 401) {
        localStorage.removeItem("ielts_ai_token");
        localStorage.removeItem("ielts_ai_user");
        setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
      } else {
        setState({ user, token, isAuthenticated: Boolean(user), isLoading: false });
      }
    }
  }, []);

  return { ...state, setAuth, updateUser, logout, initAuth };
}
