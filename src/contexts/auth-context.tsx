"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authStorage } from "@/lib/auth-storage";
import { authService } from "@/services/auth.service";
import type { AuthUser, UserRole } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomePathForRole(role?: UserRole | null): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher";
    case "student":
      return "/student";
    default:
      return "/login";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const hydrateUser = useCallback(async () => {
    const token = authStorage.getAccessToken();
    const cached = authStorage.getUser();
    if (!token || !cached) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    setUser(cached);
    try {
      const userId = cached.id || cached._id;
      if (userId) {
        const fresh = await authService.getOneUser(userId);
        const normalized: AuthUser = {
          ...fresh,
          id: fresh.id || fresh._id || userId,
        };
        authStorage.setUser(normalized);
        setUser(normalized);
      }
    } catch {
      // Interceptor handles 401/403 refresh or clear
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateUser();
  }, [hydrateUser]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await authService.login({ username, password });
    authStorage.setTokens(res.accessToken, res.refreshToken);
    authStorage.setUser(res.user);
    setUser(res.user);

    // Fetch populated profile in background
    try {
      const full = await authService.getOneUser(res.user.id);
      const normalized: AuthUser = { ...full, id: full.id || full._id || res.user.id };
      authStorage.setUser(normalized);
      setUser(normalized);
      return normalized;
    } catch {
      return res.user;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (authStorage.getAccessToken()) {
        await authService.logout();
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      authStorage.clear();
      setUser(null);
      toast.success(t("Đã đăng xuất khỏi hệ thống"));
      router.push("/login");
    }
  }, [router, t]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser: hydrateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
