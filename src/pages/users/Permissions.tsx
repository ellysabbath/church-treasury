const matrix = [
  ["TREASURER", "✓", "✓", "✓", "✓"],
  ["ASSISTANT", "✓", "—", "✓", "—"],
  ["PASTOR", "—", "✓", "✓", "—"],
  ["AUDITOR", "—", "—", "✓", "—"],
  ["DEPT_LEADER", "✓", "—", "✓", "—"],
  ["BOARD", "—", "✓", "✓", "—"],
  ["SECRETARY", "—", "✓", "✓", "—"],
];

export default function Permissions() {
  return (
    <div className="space-y-4">
      <h1 className="page-title">Ruhusa (Permissions)</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr><th className="p-2 text-left">Role</th><th>Write</th><th>Approve</th><th>View</th><th>Admin</th></tr></thead>
          <tbody>
            {matrix.map((r) => (
              <tr key={r[0]} className="border-t text-center">
                {r.map((c, i) => <td key={i} className={i === 0 ? "text-left p-2" : "p-2"}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}