import { storage } from "./storage";
import type { User } from "../types";

const KEY = "session";
const USERS = "users";

export const seedUsers: User[] = [
  {
    id: "u-mtaa-pastor",
    username: "mtaa",
    password: "mtaa",
    name: "Mchungaji Mkuu wa Mtaa",
    role: "MTAa_PASTOR",
    churchId: undefined,
    email: "mtaa@kanisa.tz",
    phone: "+255 700 000 000",
    address: "Mtaa wa Kwembe",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-kwembe-treasurer",
    username: "kwembe.treasurer",
    password: "treasurer",
    name: "Mweka Hazina — Kwembe",
    role: "TREASURER",
    churchId: "ch-kwembe",
    email: "kwembe.treasurer@kanisa.tz",
    phone: "+255 700 100 001",
    address: "Mtaa wa Kwembe",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-kwembe-pastor",
    username: "kwembe.pastor",
    password: "pastor",
    name: "Mchungaji — Kwembe",
    role: "PASTOR",
    churchId: "ch-kwembe",
    email: "kwembe.pastor@kanisa.tz",
    phone: "+255 700 100 002",
    address: "Mtaa wa Kwembe",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-kwembe-assistant",
    username: "kwembe.assistant",
    password: "assistant",
    name: "Msaidizi — Kwembe",
    role: "ASSISTANT",
    churchId: "ch-kwembe",
    email: "kwembe.assistant@kanisa.tz",
    phone: "+255 700 100 003",
    address: "Mtaa wa Kwembe",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-kwembe-secretary",
    username: "kwembe.secretary",
    password: "secretary",
    name: "Katibu — Kwembe",
    role: "SECRETARY",
    churchId: "ch-kwembe",
    email: "kwembe.secretary@kanisa.tz",
    phone: "+255 700 100 004",
    address: "Mtaa wa Kwembe",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-mbezi-treasurer",
    username: "mbezi.treasurer",
    password: "treasurer",
    name: "Mweka Hazina — Mbezi",
    role: "TREASURER",
    churchId: "ch-mbezi",
    email: "mbezi.treasurer@kanisa.tz",
    phone: "+255 700 200 001",
    address: "Mtaa wa Mbezi",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "u-mbezi-pastor",
    username: "mbezi.pastor",
    password: "pastor",
    name: "Mchungaji — Mbezi",
    role: "PASTOR",
    churchId: "ch-mbezi",
    email: "mbezi.pastor@kanisa.tz",
    phone: "+255 700 200 002",
    address: "Mtaa wa Mbezi",
    baptized: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function ensureUsers() {
  if (!localStorage.getItem("lcts:users")) storage.set(USERS, seedUsers);
}

export function login(username: string, password: string): User | null {
  // Usichukue users kutoka localStorage kwanza.
  // Tumia seedUsers moja kwa moja — hakuna sharti la kusajiliwa.
  const u = seedUsers.find(
    (x) => x.username === username && x.password === password
  );
  if (!u || u.status === "INACTIVE") return null;

  // Hifadhi session pekee — users HAWAANDIKWI kwenye localStorage.
  storage.set(KEY, u);
  return u;
}

export function logout() {
  storage.remove(KEY);
}

export function currentUser(): User | null {
  return storage.get<User | null>(KEY, null);
}

export const can = (
  user: User | null,
  action: "write" | "approve" | "view" | "admin"
) => {
  if (!user) return false;
  if (user.role === "MTAa_PASTOR") return true;
  const matrix: Record<string, string[]> = {
    TREASURER: ["write", "approve", "view"],
    ASSISTANT: ["write", "view"],
    PASTOR: ["approve", "view"],
    DEPT_LEADER: ["write", "view"],
    BOARD: ["approve", "view"],
    SECRETARY: ["view", "approve"],
    AUDITOR: ["view"],
  };
  return matrix[user.role]?.includes(action) ?? false;
};

export const canAccessChurch = (
  user: User | null,
  targetChurchId: string
): boolean => {
  if (!user) return false;
  if (user.role === "MTAa_PASTOR") return true;
  return user.churchId === targetChurchId;
};