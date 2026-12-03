import { getAudit } from "../../lib/audit";
export default function AuditLog() {
  const list = getAudit();
  return (
    <div className="space-y-4">
      <h1 className="page-title">Audit Log</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr><th className="p-2 text-left">Wakati</th><th className="p-2">Mtumiaji</th><th className="p-2">Kitendo</th><th className="p-2">Entity</th></tr></thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-2">{new Date(e.at).toLocaleString("sw-TZ")}</td>
                <td className="p-2">{e.user}</td>
                <td className="p-2">{e.action}</td>
                <td className="p-2">{e.entity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}