import { storage } from "./storage";
import type { AuditEntry } from "../types";
import { currentUser } from "./auth";
import { getActiveChurchId } from "./churches";

const KEY = "audit";

export function log(action: string, entity: string, entityId: string, before?: any, after?: any) {
  const user = currentUser();
  const e: AuditEntry = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    user: user?.username ?? "system",
    churchId: getActiveChurchId(),
    action,
    entity,
    entityId,
    before,
    after,
  };
  const list = storage.get<AuditEntry[]>(KEY, []);
  storage.set(KEY, [e, ...list].slice(0, 2000));
}

export function getAudit() {
  return storage.get<AuditEntry[]>(KEY, []);
}