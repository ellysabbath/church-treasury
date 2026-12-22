
import axios, {
  type InternalAxiosRequestConfig,
  type AxiosError,
} from "axios";

// ============================================================
// API BASE URL
// ============================================================

const BASE_URL = (
  import.meta.env.VITE_API_URL || "https://server1.garagenea.com/church-api/api"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

// ============================================================
// TOKEN STORAGE
// ============================================================

const ACCESS_KEY = "hazina_access";
const REFRESH_KEY = "hazina_refresh";
const USER_KEY = "hazina_user";

export const authStorage = {
  getAccess: (): string | null => {
    return localStorage.getItem(ACCESS_KEY);
  },

  getRefresh: (): string | null => {
    return localStorage.getItem(REFRESH_KEY);
  },

  getUser: () => {
    const user = localStorage.getItem(USER_KEY);

    try {
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  set: (access: string, refresh: string, user: any) => {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  setAccess: (access: string) => {
    localStorage.setItem(ACCESS_KEY, access);
  },

  setUser: (user: any) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// ============================================================
// PUBLIC ENDPOINTS
// ============================================================

const PUBLIC_PREFIXES = [
  "auth/login/",
  "auth/register/",
  "auth/reset/",
  "auth/refresh/",
];

// ============================================================
// CHECK PUBLIC URL
// ============================================================

function isPublicUrl(url: string): boolean {
  const cleanUrl = url.split("?")[0].replace(/^\/+/, "");

  return PUBLIC_PREFIXES.some((prefix) =>
    cleanUrl.startsWith(prefix)
  );
}

// ============================================================
// REQUEST INTERCEPTOR
// ============================================================

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const url = config.url || "";
    const token = authStorage.getAccess();

    // Public endpoints do not require JWT.
    if (isPublicUrl(url)) {
      config.headers.delete("Authorization");
      return config;
    }

    // Attach JWT to protected endpoints.
    if (token) {
      config.headers.set("Authorization", `Bearer ${token}`);
    } else {
      config.headers.delete("Authorization");
    }

    // Debug without exposing token.
    console.log("[HAZINA API]", {
      endpoint: url,
      method: config.method?.toUpperCase(),
      tokenExists: Boolean(token),
      authorizationAttached: Boolean(
        config.headers.get("Authorization")
      ),
    });

    return config;
  },

  (error) => Promise.reject(error)
);

// ============================================================
// RESPONSE INTERCEPTOR
// ============================================================

api.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    if (status === 401) {
      console.error("[HAZINA API 401]", {
        endpoint: url,
        response: error.response?.data,
      });

      // Do not clear credentials for public endpoints.
      if (!isPublicUrl(url)) {
        authStorage.clear();

        // Notify the application if needed.
        window.dispatchEvent(
          new CustomEvent("hazina:unauthorized")
        );
      }
    }

    return Promise.reject(error);
  }
);

// ============================================================
// EXPORT
// ============================================================

export default api;
