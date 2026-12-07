import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { authApi, type BackendUser } from "./aut";

type AuthContextType = {
  user: BackendUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (u: string, p: string) => Promise<BackendUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (roles: BackendUser["role"][]) => boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Anza na user kutoka localStorage (synchronous) — sio null
  const [user, setUser] = useState<BackendUser | null>(() => authApi.currentUser());
  const [loading, setLoading] = useState(false); // ← false kwa default
  const nav = useNavigate();

  useEffect(() => {
    // Kama tayari tuna token + user, tunathibitisha kwa backend
    const token = authApi.isAuthenticated();
    if (!token) {
      // Hakuna token — hakuna kitu cha kuangalia
      setLoading(false);
      return;
    }

    // Kama tuna token lakini user haipo, tunachukua kutoka backend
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
  }, []); // eslint-disable-line

  const login = async (username: string, password: string) => {
    const u = await authApi.login(username, password);
    setUser(u); // ← update state mara moja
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

  const hasRole = (roles: BackendUser["role"][]) =>
    !!user && roles.includes(user.role);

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

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}