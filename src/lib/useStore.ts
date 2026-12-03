import { useEffect, useState } from "react";
import { storage } from "./storage";

export function useStore<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => storage.get<T>(key, fallback));
  useEffect(() => {
    const load = () => setValue(storage.get<T>(key, fallback));
    window.addEventListener("lcts:changed", load);
    return () => window.removeEventListener("lcts:changed", load);
  }, [key]);
  const set = (v: T) => storage.set(key, v);
  return [value, set];
}