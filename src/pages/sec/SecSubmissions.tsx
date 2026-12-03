import { useStore } from "../../lib/useStore";
import { money } from "../../lib/format";
import Table from "../../components/Table";
import type { Report } from "../../types";

export default function SecSubmissions() {
  const [reports] = useStore<Report[]>("reports", []);
  const list = reports.filter((r) => r.type === "SEC_AMANA");
  return (
    <div className="space-y-4">
      <h1 className="page-title">SEC Submissions</h1>
      <Table head={["Mwezi", "Kiasi", "Ilitumwa", "Hali"]}>
        {list.map((r) => (
          <tr key={r.id} className="border-t">
            <td className="p-2">{r.month}</td>
            <td className="p-2">{money(r.payload?.total ?? 0)}</td>
            <td className="p-2">{r.submittedAt?.slice(0,10) ?? "—"}</td>
            <td className="p-2">{r.submitted ? "✓" : "✗"}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}