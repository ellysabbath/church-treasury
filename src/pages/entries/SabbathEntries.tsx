import { Link } from "react-router-dom";
import { useStore } from "../../lib/useStore";
import Table from "../../components/Table";
import EmptyState from "../../components/EmptyState";
import { money, dateFmt } from "../../lib/format";
import type { SabbathEntry } from "../../types";

export default function SabbathEntries() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="page-title">Sabbath Entries</h1>
        <Link to="/entries/new" className="btn-primary">+ New Entry</Link>
      </div>
      {entries.length === 0 ? <EmptyState message="Hakuna ingizo bado." /> :
        <Table head={["Tarehe", "Sabato", "Zaka", "Sadaka", "SEC 50%", "Risiti", ""]}>
          {entries.map((e) => (
            <tr key={e.id} className="border-t">
              <td className="p-2">{dateFmt(e.date)}</td>
              <td className="p-2">{e.sabbathNumber}</td>
              <td className="p-2">{money(e.tithe)}</td>
              <td className="p-2">{money(e.sadakaTotal)}</td>
              <td className="p-2">{money(e.sadakaTotal * 0.5)}</td>
              <td className="p-2">{e.receiptNo}</td>
              <td className="p-2"><Link className="btn" to={`/entries/${e.id}`}>Fungua</Link></td>
            </tr>
          ))}
        </Table>}
    </div>
  );
}