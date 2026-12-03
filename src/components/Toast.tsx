import { useEffect, useState } from "react";
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2500); };
  const node = msg ? (
    <div className="fixed bottom-4 right-4 bg-slate-900 text-white px-4 py-2 rounded shadow">{msg}</div>
  ) : null;
  return { show, node };
}