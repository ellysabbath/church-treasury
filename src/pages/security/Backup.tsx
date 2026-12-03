import { exportAll, importAll } from "../../lib/backup";

export default function Backup() {
  const download = () => {
    const b = exportAll();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `hazina-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await importAll(file);
    alert("Backup imepakiwa.");
    location.reload();
  };
  return (
    <div className="space-y-4">
      <h1 className="page-title">Backup</h1>
      <div className="card space-y-3">
        <button className="btn-primary" onClick={download}>
          Pakua Backup (JSON)
        </button>
        <label className="block">
          <span className="text-xs">Pakia Backup</span>
          <input type="file" accept=".json" onChange={upload} className="input" />
        </label>
        <p className="text-xs text-slate-500">Auto-backup ya kila wiki iko tayari (localStorage).</p>
      </div>
    </div>
  );
}