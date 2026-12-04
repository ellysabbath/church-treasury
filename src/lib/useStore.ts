
import { useCallback, useEffect, useState } from "react";
import { storage } from "./storage";

type StoreUpdater<T> = T | ((previous: T) => T);

export function useStore<T>(
  key: string,
  fallback: T
): [T, (value: StoreUpdater<T>) => void] {
  const [value, setValue] = useState<T>(() =>
    storage.get<T>(key, fallback)
  );

  useEffect(() => {
    const load = () => {
      setValue(storage.get<T>(key, fallback));
    };

    window.addEventListener("lcts:changed", load);

    return () => {
      window.removeEventListener("lcts:changed", load);
    };
  }, [key, fallback]);

  const set = useCallback(
    (nextValue: StoreUpdater<T>) => {
      setValue((previous) => {
        const next =
          typeof nextValue === "function"
            ? (nextValue as (previous: T) => T)(previous)
            : nextValue;

        storage.set(key, next);

        return next;
      });
    },
    [key]
  );

  return [value, set];
}
