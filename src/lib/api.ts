import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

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
// REQUEST INTERCEPTOR — attach JWT kama ipo
// ============================================================
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = authStorage.getAccess();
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
    // ⚠️ HATU-REDIRECT KWENDA /login.
    // ⚠️ HATU-CLEAR storage.
    // ⚠️ HATU-REFRESH token.
    // Tunarudisha error tu — pages zinashughulikia.
    return Promise.reject(error);
  }
);

export default api;