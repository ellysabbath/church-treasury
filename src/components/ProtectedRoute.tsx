import { type ReactNode } from "react";
import { useAuth } from "../lib/AuthContext";
import { type BackendUser } from "../lib/aut";

type Props = {
  children: ReactNode;
  roles?: BackendUser["role"][];
};

export default function ProtectedRoute({ children, roles }: Props) {
  const { user, loading } = useAuth();

  // Loading — spinner fupi wakati AuthContext inakagua
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-500">Inakagua...</div>
      </div>
    );
  }

  // ============================================================
  // HAKUNA REDIRECT KWENDA /login.
  // Mtumiaji anaendelea hata bila kuingia.
  // ============================================================

  // Role check — inafanya kazi TU kama `roles` imepitishwa
  // na mtumiaji ameingia. Kama hajaingia, hatuzuii.
  if (roles && user && !roles.includes(user.role)) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-700">
          <div className="text-lg font-bold">Huna ruhusa</div>
          <p className="text-sm mt-1">
            Ukurasa huu ni wa {roles.join(", ")} pekee.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}