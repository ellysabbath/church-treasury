import type  { ReactNode } from "react";
import { currentUser, can } from "../lib/auth";

export default function RequireRole({
  action,
  children,
}: {
  action: "write" | "approve" | "view" | "admin";
  children: ReactNode;
}) {
  const u = currentUser();
  if (!can(u, action)) {
    return <div className="card text-red-700">Ruhusa imekataliwa.</div>;
  }
  return <>{children}</>;
}