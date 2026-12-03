import { currentUser, can } from "../lib/auth";
import { ReactNode } from "react";
export default function RequireRole({ action, children }: { action: "write" | "approve" | "view" | "admin"; children: ReactNode }) {
  const u = currentUser();
  if (!can(u?.role, action)) return <div className="card text-red-700">Ruhusa imekataliwa.</div>;
  return <>{children}</>;
}