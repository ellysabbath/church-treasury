import { storage } from "./storage";
import type { Mtaa } from "../types";

const KEY = "mtaa";

export const defaultMtaa: Mtaa = {
  id: "mtaa-kwembe",
  name: "Mtaa wa Kwembe",
  district: "Dar es Salaam",
  leaderUserId: "u-mtaa-pastor",
  createdAt: new Date().toISOString(),
};

export function getMtaa(): Mtaa {
  return storage.get<Mtaa>(KEY, defaultMtaa);
}

export function saveMtaa(m: Mtaa) {
  storage.set(KEY, m);
}