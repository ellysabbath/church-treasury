import { useStore } from "../../lib/useStore";
import { defaultSettings } from "../../lib/storage";
import Field from "../../components/Field";
import type { Settings } from "../../types";

export default function SettingsPage() {
  const [s, setS] = useStore<Settings>("settings", defaultSettings);
  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">Settings</h1>
      <div className="card grid grid-cols-2 gap-3">
        <Field label="Jina la Mtaa">
          <input
            className="input"
            value={s.mtaaName}
            onChange={(e) => setS({ ...s, mtaaName: e.target.value })}
          />
        </Field>
        <Field label="Wilaya / Conference">
          <input
            className="input"
            value={s.district}
            onChange={(e) => setS({ ...s, district: e.target.value })}
          />
        </Field>
        <Field label="Siku ya Kufunga Mwezi">
          <input
            type="number"
            className="input"
            value={s.closeDay}
            onChange={(e) => setS({ ...s, closeDay: Number(e.target.value) })}
          />
        </Field>
        <Field label="Siku ya Auto-Submit SEC">
          <input
            type="number"
            className="input"
            value={s.autoSubmitDay}
            onChange={(e) => setS({ ...s, autoSubmitDay: Number(e.target.value) })}
          />
        </Field>
      </div>
    </div>
  );
}