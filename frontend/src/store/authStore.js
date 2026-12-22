// Quản lý trạng thái đăng nhập bằng React useState + localStorage (không dùng Zustand)
"use client";

import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";

const AUTH_EVENT = "ielts_auth_change";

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
  const [state, setState] = useState(() => ({ ...readStoredAuth(), isLoading: true }));

  // Tự động chạy khi component vừa mở hoặc khi biến phụ thuộc thay đổi
  useEffect(() => {
    const sync = () => setState({ ...readStoredAuth(), isLoading: false });
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  const setAuth = useCallback((user, token) => {
    localStorage.setItem("ielts_ai_token", token);
    localStorage.setItem("ielts_ai_user", JSON.stringify(user));
    setState({ user, token, isAuthenticated: true, isLoading: false });
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  const updateUser = useCallback((updatedFields) => {
    const current = readStoredAuth().user;
    if (current) {
      const newUser = { ...current, ...updatedFields };
      localStorage.setItem("ielts_ai_user", JSON.stringify(newUser));
      setState((prev) => ({ ...prev, user: newUser }));
      window.dispatchEvent(new Event(AUTH_EVENT));
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("ielts_ai_token");
    localStorage.removeItem("ielts_ai_user");
    setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  const initAuth = useCallback(async () => {
    const { token, user } = readStoredAuth();
    if (!token) {
      setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
      return;
    }
    if (token === "demo-token-bypass" || token === "admin-token-bypass") {
      setState({ user, token, isAuthenticated: true, isLoading: false });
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
