import { useEffect, useState } from "react";
import { storage } from "./storage";
import type { Church } from "../types";

const KEY = "churches";
const KEY_ACTIVE = "activeChurchId";

export const seedChurches: Church[] = [
  {
    id: "ch-kwembe",
    name: "Kanisa la Kwembe",
    code: "KWM-01",
    address: "Mtaa wa Kwembe, Dar es Salaam",
    mtaaId: "mtaa-kwembe",
    phone: "+255 700 111 222",
    email: "kwembe@kanisa.tz",
    secAccount: "0123456789000",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "ch-mbezi",
    name: "Kanisa la Mbezi",
    code: "KWM-02",
    address: "Mtaa wa Mbezi, Dar es Salaam",
    mtaaId: "mtaa-kwembe",
    phone: "+255 700 333 444",
    email: "mbezi@kanisa.tz",
    secAccount: "0123456789001",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export function ensureChurches() {
  if (!localStorage.getItem("lcts:churches")) storage.set(KEY, seedChurches);
  if (!localStorage.getItem("lcts:activeChurchId")) {
    storage.set(KEY_ACTIVE, seedChurches[0].id);
  }
}

export function listChurches(): Church[] {
  return storage.get<Church[]>(KEY, seedChurches);
}

export function getChurch(id: string | undefined | null): Church | null {
  if (!id) return null;
  return listChurches().find((c) => c.id === id) ?? null;
}

export function getActiveChurchId(): string {
  return storage.get<string>(KEY_ACTIVE, seedChurches[0].id);
}

export function setActiveChurchId(id: string) {
  storage.set(KEY_ACTIVE, id);
}

export function saveChurch(church: Church) {
  const list = listChurches();
  const idx = list.findIndex((c) => c.id === church.id);
  const next =
    idx === -1
      ? [...list, church]
      : list.map((c) => (c.id === church.id ? { ...church, updatedAt: new Date().toISOString() } : c));
  storage.set(KEY, next);
}

export function deleteChurch(id: string) {
  storage.set(KEY, listChurches().filter((c) => c.id !== id));
}

export function useActiveChurch(): [Church, (id: string) => void, Church[], boolean] {
  const [id, setId] = useState(getActiveChurchId());
  const [list, setList] = useState(listChurches());

  useEffect(() => {
    const load = () => {
      setId(getActiveChurchId());
      setList(listChurches());
    };
    load();
    window.addEventListener("lcts:changed", load);
    return () => window.removeEventListener("lcts:changed", load);
  }, []);

  const church = getChurch(id) ?? list[0];

  const set = (nextId: string) => {
    setActiveChurchId(nextId);
    setId(nextId);
  };

  // Always true — no restrictions
  return [church, set, list, true];
}