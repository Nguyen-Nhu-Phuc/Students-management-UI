import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { LOCALE_COOKIE, normalizeLocale } from "./language";
import { authStorage } from "./auth-storage";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/v1/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

function getRequestLocale() {
  const value = typeof document === "undefined"
    ? undefined
    : document.cookie.split("; ").find((cookie) => cookie.startsWith(`${LOCALE_COOKIE}=`))?.split("=")[1];
  return normalizeLocale(value);
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers.set("Accept-Language", getRequestLocale());
  const token = authStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = authStorage.getRefreshToken();
  if (!refreshToken) return null;
  try {
    const res = await axios.post<{ accessToken: string }>(
      `${API_BASE_URL}/users/refresh-token`,
      { refreshToken },
      { headers: { "Accept-Language": getRequestLocale() } }
    );
    const newAccessToken = res.data?.accessToken;
    if (newAccessToken) {
      authStorage.setTokens(newAccessToken);
      return newAccessToken;
    }
    return null;
  } catch {
    return null;
  }
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const message = error.response?.data?.message || "";

    const isTokenExpired =
      status === 401 ||
      (status === 403 &&
        (message.toLowerCase().includes("token") ||
          message.toLowerCase().includes("expired")));

    const isAuthRoute =
      originalRequest?.url?.includes("/users/login") ||
      originalRequest?.url?.includes("/users/refresh-token") ||
      originalRequest?.url?.includes("/users/register-admin");

    if (originalRequest && isTokenExpired && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (newToken && originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }

      authStorage.clear();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);
