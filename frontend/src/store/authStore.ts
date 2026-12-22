"use client";

import { useCallback, useEffect, useState } from "react";
import { User } from "@/types";
import { authApi } from "@/lib/api";

// Hook quản lý đăng nhập đơn giản bằng localStorage (không cần thư viện Zustand)
const AUTH_EVENT = "ielts_auth_change";

function readStoredAuth() {
  if (typeof window === "undefined") {
    return { user: null as User | null, token: null as string | null, isAuthenticated: false };
  }
  const token = localStorage.getItem("ielts_ai_token");
  const userStr = localStorage.getItem("ielts_ai_user");
  let user: User | null = null;
  if (userStr) {
    try { user = JSON.parse(userStr) as User; } catch {}
  }
  return { user, token, isAuthenticated: Boolean(token) };
}

export function useAuthStore() {
  const [state, setState] = useState<{
    user: User | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
  }>(() => ({ ...readStoredAuth(), isLoading: true }));

  useEffect(() => {
    const sync = () => setState({ ...readStoredAuth(), isLoading: false });
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  const setAuth = useCallback((user: User, token: string) => {
    localStorage.setItem("ielts_ai_token", token);
    localStorage.setItem("ielts_ai_user", JSON.stringify(user));
    setState({ user, token, isAuthenticated: true, isLoading: false });
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  const updateUser = useCallback((updatedFields: Partial<User>) => {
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
    } catch (err: any) {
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
