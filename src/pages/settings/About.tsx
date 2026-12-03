import { getMtaa } from "../../lib/mtaa";
import { listChurches } from "../../lib/churches";

export default function About() {
  const mtaa = getMtaa();
  const churches = listChurches();
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">Kuhusu Mfumo</h1>
      <div className="card space-y-2 text-sm">
        <p><b>Mfumo wa Hazina ya Kanisa</b> — Toleo 2.0 (Multi-Church)</p>
        <p><b>Mtaa:</b> {mtaa.name} · {mtaa.district}</p>
        <p><b>Makanisa:</b> {churches.length}</p>
        <p className="text-slate-600">
          Mchungaji Mkuu wa Mtaa anaona makanisa yote. Kila kanisa lina wahazini wake,
          mchungaji wake, msaidizi wake, na katibu wake.
        </p>
        <p>Moduli: Amana za SEC, Fedha za Kanisa (21), Bajeti, Maombi, Matumizi, Ripoti</p>
      </div>
    </div>
  );
}