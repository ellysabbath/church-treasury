import { storage } from "./storage";
import type { User, Role } from "../types";
const KEY = "session";
const USERS = "users";
const seed: User[] = [
  { id: "u1", username: "treasurer", password: "treasurer", name: "Mweka Hazina", role: "TREASURER" },
  { id: "u2", username: "pastor", password: "pastor", name: "Mchungaji", role: "PASTOR" },
  { id: "u3", username: "assistant", password: "assistant", name: "Msaidizi", role: "ASSISTANT" },
  { id: "u4", username: "auditor", password: "auditor", name: "Mkaguzi", role: "AUDITOR" },
];
export function ensureUsers() {
  if (!localStorage.getItem("lcts:users")) storage.set(USERS, seed);
}
export function login(username: string, password: string): User | null {
  const users = storage.get<User[]>(USERS, seed);
  const u = users.find((x) => x.username === username && x.password === password);
  if (u) { storage.set(KEY, u); return u; }
  return null;
}
export function logout() { storage.remove(KEY); }
export function currentUser(): User | null { return storage.get<User | null>(KEY, null); }
export const can = (role: Role | undefined, action: "write" | "approve" | "view" | "admin") => {
  if (!role) return false;
  const matrix: Record<Role, string[]> = {
    TREASURER: ["write", "approve", "view", "admin"],
    ASSISTANT: ["write", "view"],
    PASTOR: ["approve", "view"],
    AUDITOR: ["view"],
    DEPT_LEADER: ["write", "view"],
    BOARD: ["approve", "view"],
    SECRETARY: ["view", "approve"],
  };
  return matrix[role]?.includes(action) ?? false;
};