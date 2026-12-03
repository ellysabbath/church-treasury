import { storage } from "./storage";
export function exportAll(): Blob {
  const dump: Record<string, any> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith("lcts:")) dump[k.replace("lcts:", "")] = JSON.parse(localStorage.getItem(k)!);
  }
  return new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
}
export function importAll(file: File): Promise<void> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const dump = JSON.parse(r.result as string);
        for (const [k, v] of Object.entries(dump)) storage.set(k, v);
        res();
      } catch (e) { rej(e); }
    };
    r.readAsText(file);
  });
}
export function autoBackupWeekly() {
  const last = localStorage.getItem("lcts:lastBackup");
  const now = Date.now();
  if (!last || now - Number(last) > 7 * 86_400_000) {
    localStorage.setItem("lcts:lastBackup", String(now));
    localStorage.setItem("lcts:lastBackupData", JSON.stringify(exportAll()));
  }
}