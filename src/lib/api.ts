import axios, { type InternalAxiosRequestConfig, type AxiosError } from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ============================================================
// TOKEN STORAGE
// ============================================================
const ACCESS_KEY = "hazina_access";
const REFRESH_KEY = "hazina_refresh";
const USER_KEY = "hazina_user";

export const authStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  getUser: () => {
    const u = localStorage.getItem(USER_KEY);
    try {
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
  set: (access: string, refresh: string, user: any) => {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  setAccess: (access: string) => localStorage.setItem(ACCESS_KEY, access),
  setUser: (user: any) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// ============================================================
// PUBLIC ENDPOINTS — hazitumii token
// ============================================================
const PUBLIC_PREFIXES = [
  "/auth/login/",
  "/auth/register/",
  "/auth/reset/",
  "/auth/refresh/",
  "/auth/sms/",
  "/churches/",
  "/mtaa/",
  "/departments/",
  "/settings/",
  "/entries/",
  "/expenses/",
  "/requisitions/",
  "/budgets/",
  "/transfers/",
  "/reports/",
  "/audit/",
  "/users/",
];

function isPublicUrl(url: string): boolean {
  const clean = url.replace(/^\/+/, "/");
  return PUBLIC_PREFIXES.some((p) => clean.startsWith(p));
}

// ============================================================
// REQUEST INTERCEPTOR
// ============================================================
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const url = config.url || "";
  const token = authStorage.getAccess();

  // Kama ni public endpoint — HATUWEKI token
  if (isPublicUrl(url)) {
    if (config.headers) {
      delete (config.headers as any).Authorization;
    }
    return config;
  }

  // Kama ni protected endpoint — WEKA token kama ipo
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ============================================================
// RESPONSE INTERCEPTOR — HAKUNA REDIRECT
// ============================================================
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    // Tunashughulikia 401 kwa protected endpoints tu
    if (error.response?.status === 401) {
      const url = error.config?.url || "";
      if (!isPublicUrl(url)) {
        // Token imeisha muda — futa
        authStorage.clear();
      }
    }
    return Promise.reject(error);
  }
);

export default api;