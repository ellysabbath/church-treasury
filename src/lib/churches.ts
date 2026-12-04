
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

export function ensureChurches(): void {
  if (!localStorage.getItem("lcts:churches")) {
    storage.set(KEY, seedChurches);
  }

  if (!localStorage.getItem("lcts:activeChurchId")) {
    storage.set(KEY_ACTIVE, seedChurches[0].id);
  }
}

export function listChurches(): Church[] {
  return storage.get<Church[]>(KEY, seedChurches);
}

export function getChurch(
  id: string | undefined | null
): Church | null {
  if (!id) return null;

  return listChurches().find((church) => church.id === id) ?? null;
}

export function getActiveChurchId(): string {
  return storage.get<string>(KEY_ACTIVE, seedChurches[0].id);
}

export function setActiveChurchId(id: string): void {
  storage.set(KEY_ACTIVE, id);
}

export function saveChurch(church: Church): void {
  const churches = listChurches();

  const exists = churches.some((item) => item.id === church.id);

  const next = exists
    ? churches.map((item) =>
        item.id === church.id
          ? {
              ...church,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    : [...churches, church];

  storage.set(KEY, next);
}

export function deleteChurch(id: string): void {
  storage.set(
    KEY,
    listChurches().filter((church) => church.id !== id)
  );

  if (getActiveChurchId() === id) {
    const remaining = listChurches();

    if (remaining.length > 0) {
      setActiveChurchId(remaining[0].id);
    }
  }
}

export function useActiveChurch(): [
  Church,
  (id: string) => void,
  Church[],
  boolean
] {
  const [id, setId] = useState<string>(() => getActiveChurchId());
  const [list, setList] = useState<Church[]>(() => listChurches());

  useEffect(() => {
    const load = () => {
      const churches = listChurches();

      setList(churches);
      setId(getActiveChurchId());
    };

    load();

    window.addEventListener("lcts:changed", load);

    return () => {
      window.removeEventListener("lcts:changed", load);
    };
  }, []);

  const church =
    list.find((item) => item.id === id) ??
    list[0] ??
    seedChurches[0];

  const set = (nextId: string) => {
    setActiveChurchId(nextId);
    setId(nextId);
  };

  return [church, set, list, true];
}
