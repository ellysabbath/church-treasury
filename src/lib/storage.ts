import type { Settings } from "../types";

const PREFIX = "lcts:";

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("lcts:changed", { detail: key }));
  },
  remove(key: string) {
    localStorage.removeItem(PREFIX + key);
    window.dispatchEvent(new CustomEvent("lcts:changed", { detail: key }));
  },
};

export const defaultSettings: Settings = {
  mtaaName: "Mtaa wa Kwembe",
  district: "Dar es Salaam",
  autoSubmitDay: 10,
  closeDay: 5,
};