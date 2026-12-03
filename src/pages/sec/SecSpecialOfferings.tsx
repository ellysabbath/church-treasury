import { useStore } from "../../lib/useStore";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import type { SabbathEntry } from "../../types";

export default function SecSpecialOfferings() {
  const [entries] = useStore<SabbathEntry[]>("entries", []);
  const rows: { month: string; name: string; amount: number }[] = [];
  entries.forEach((e) => e.specialOfferings.forEach((s) => rows.push({ month: e.month, name: s.name, amount: s.amount })));
  return (
    <div className="space-y-4">
      <h1 className="page-title">Sadaka Maalum za SEC</h1>
      <Table head={["Mwezi", "Jina", "Kiasi"]}>
        {rows.map((r, i) => (
          <tr key={i} className="border-t">
            <td className="p-2">{r.month}</td>
            <td className="p-2">{r.name}</td>
            <td className="p-2">{money(r.amount)}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}