// ============================================================
// src/lib/AuthContext.tsx
// ============================================================
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { authApi, type BackendUser } from "../lib/aut";

// ============================================================
// ROLE TYPE
// ============================================================
export type Role =
  | "MCHUNGAJI"
  | "MZEE_KIONGOZI"
  | "MHAZINI"
  | "MKUU_WA_UWAKILI";

// ============================================================
// CONTEXT TYPE
// ============================================================
type AuthContextType = {
  user: BackendUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (u: string, p: string) => Promise<BackendUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: Role[]) => boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

// ============================================================
// PROVIDER
// ============================================================
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BackendUser | null>(() =>
    authApi.currentUser()
  );
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    const token = authApi.isAuthenticated();
    if (!token) {
      setLoading(false);
      return;
    }

    if (!user) {
      setLoading(true);
      authApi
        .me()
        .then((me) => setUser(me))
        .catch(() => {
          authApi.logout().finally(() => setUser(null));
        })
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username: string, password: string) => {
    const u = await authApi.login(username, password);
    setUser(u);
    return u;
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    nav("/login", { replace: true });
  };

  const refreshUser = async () => {
    const u = await authApi.me();
    setUser(u);
  };

  const hasRole = (roles: Role[]) =>
    !!user && roles.includes(user.role as Role);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================
// HOOK
// ============================================================
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}