import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import { useActiveChurch } from "../../lib/churches";
import { ACCOUNTS } from "../../lib/accounts";
import Field from "../../components/Field";
import { money, todayISO } from "../../lib/format";
import { log } from "../../lib/audit";
import type { SabbathEntry } from "../../types";

export default function EntryNew() {
  const [church] = useActiveChurch();
  const [entries, setEntries] = useStore<SabbathEntry[]>("entries", []);
  const nav = useNavigate();
  const [f, setF] = useState<SabbathEntry>({
    id: crypto.randomUUID(),
    churchId: church.id,
    date: todayISO(),
    sabbathNumber: 1,
    month: todayISO().slice(0, 7),
    tithe: 0,
    sadakaTotal: 0,
    campsSEC: 0,
    campsLocal: 0,
    specialOfferings: [],
    departmentIncomes: {},
    receiptNo: "",
    enteredBy: "treasurer",
    closed: false,
  });

  const save = () => {
    setEntries([...entries, f]);
    log("CREATE", "entry", f.id, null, f);
    nav("/entries");
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="page-title">Ingizo Jipya la Sabato — {church.name}</h1>
      <div className="card grid grid-cols-2 md:grid-cols-4 gap-3">
        <Field label="Tarehe">
          <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value, month: e.target.value.slice(0, 7) })} />
        </Field>
        <Field label="Sabato ya">
          <select className="input" value={f.sabbathNumber} onChange={(e) => setF({ ...f, sabbathNumber: Number(e.target.value) as any })}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Sabato {n}</option>)}
          </select>
        </Field>
        <Field label="Risiti">
          <input className="input" value={f.receiptNo} onChange={(e) => setF({ ...f, receiptNo: e.target.value })} />
        </Field>
        <Field label="Aliyeweka">
          <input className="input" value={f.enteredBy} onChange={(e) => setF({ ...f, enteredBy: e.target.value })} />
        </Field>
        <Field label="Zaka (100% SEC)">
          <input type="number" className="input" value={f.tithe} onChange={(e) => setF({ ...f, tithe: Number(e.target.value) })} />
        </Field>
        <Field label="Sadaka Jumla (50/50)">
          <input type="number" className="input" value={f.sadakaTotal} onChange={(e) => setF({ ...f, sadakaTotal: Number(e.target.value) })} />
        </Field>
        <Field label="Makambi (SEC)">
          <input type="number" className="input" value={f.campsSEC} onChange={(e) => setF({ ...f, campsSEC: Number(e.target.value) })} />
        </Field>
        <Field label="Makambi (Local)">
          <input type="number" className="input" value={f.campsLocal} onChange={(e) => setF({ ...f, campsLocal: Number(e.target.value) })} />
        </Field>
      </div>
      <div className="card">
        <div className="text-sm mb-2 font-medium">Mgawanyo wa Sadaka (auto)</div>
        <div className="text-sm">SEC: <b>{money(f.sadakaTotal * 0.5)}</b> · Kanisa: <b>{money(f.sadakaTotal * 0.5)}</b></div>
      </div>
      <div className="card">
        <div className="text-sm mb-2 font-medium">Sadaka Maalum (SEC)</div>
        {f.specialOfferings.map((s, i) => (
          <div key={i} className="flex gap-2 mb-1">
            <input className="input flex-1" placeholder="Jina" value={s.name} onChange={(e) => { const n = [...f.specialOfferings]; n[i] = { ...n[i], name: e.target.value }; setF({ ...f, specialOfferings: n }); }} />
            <input className="input w-32" type="number" value={s.amount} onChange={(e) => { const n = [...f.specialOfferings]; n[i] = { ...n[i], amount: Number(e.target.value) }; setF({ ...f, specialOfferings: n }); }} />
            <button className="btn-danger" onClick={() => setF({ ...f, specialOfferings: f.specialOfferings.filter((_, j) => j !== i) })}>Ondoa</button>
          </div>
        ))}
        <button className="btn" onClick={() => setF({ ...f, specialOfferings: [...f.specialOfferings, { name: "", amount: 0 }] })}>+ Ongeza</button>
      </div>
      <div className="card">
        <div className="text-sm mb-2 font-medium">Mapato kwa Akaunti (21)</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {ACCOUNTS.filter((a) => !a.isAutoSadaka).map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <span className="text-xs flex-1">{a.name}</span>
              <input type="number" className="input w-28" value={f.departmentIncomes[a.id] ?? 0} onChange={(e) => setF({ ...f, departmentIncomes: { ...f.departmentIncomes, [a.id]: Number(e.target.value) } })} />
            </div>
          ))}
        </div>
      </div>
      <button className="btn-primary" onClick={save}>Hifadhi</button>
    </div>
  );
}