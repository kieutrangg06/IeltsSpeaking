import { create } from "zustand";
import { User } from "@/types";
import { authApi } from "@/lib/api";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (user: Partial<User>) => void;
  logout: () => void;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,

  setAuth: (user: User, token: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("ielts_ai_token", token);
      localStorage.setItem("ielts_ai_user", JSON.stringify(user));
    }
    set({ user, token, isAuthenticated: true, isLoading: false });
  },

  updateUser: (updatedFields: Partial<User>) => {
    const current = get().user;
    if (current) {
      const newUser = { ...current, ...updatedFields };
      if (typeof window !== "undefined") {
        localStorage.setItem("ielts_ai_user", JSON.stringify(newUser));
      }
      set({ user: newUser });
    }
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("ielts_ai_token");
      localStorage.removeItem("ielts_ai_user");
    }
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  initAuth: async () => {
    if (typeof window === "undefined") {
      set({ isLoading: false });
      return;
    }

    const token = localStorage.getItem("ielts_ai_token");
    const storedUserStr = localStorage.getItem("ielts_ai_user");

    if (!token) {
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      return;
    }

    // Set optimistic state from localStorage
    let currentUser: User | null = null;
    if (storedUserStr) {
      try {
        currentUser = JSON.parse(storedUserStr) as User;
        set({ user: currentUser, token, isAuthenticated: true });
      } catch (e) {
        console.error("Failed to parse stored user", e);
      }
    }

    // Bypass server check for demo mock token
    if (token === "demo-token-bypass" || token === "admin-token-bypass") {
      set({ user: currentUser, token, isAuthenticated: true, isLoading: false });
      return;
    }

    // Validate with backend
    try {
      const me = await authApi.getMe();
      localStorage.setItem("ielts_ai_user", JSON.stringify(me));
      set({ user: me, token, isAuthenticated: true, isLoading: false });
    } catch (err: any) {
      if (err.response?.status === 401) {
        // Genuine 401: Token expired
        console.warn("Auth token expired on server:", err);
        localStorage.removeItem("ielts_ai_token");
        localStorage.removeItem("ielts_ai_user");
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      } else {
        // Network connection error: Keep stored user session so user is not kicked out
        console.warn("Backend server not reachable, maintaining local session.");
        if (currentUser) {
          set({ user: currentUser, token, isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
      }
    }
  },
}));
