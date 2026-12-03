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
        <Field label="Jina la Kanisa"><input className="input" value={s.churchName} onChange={(e) => setS({ ...s, churchName: e.target.value })} /></Field>
        <Field label="Anwani"><input className="input" value={s.churchAddress} onChange={(e) => setS({ ...s, churchAddress: e.target.value })} /></Field>
        <Field label="Akaunti SEC"><input className="input" value={s.secAccount} onChange={(e) => setS({ ...s, secAccount: e.target.value })} /></Field>
        <Field label="Siku ya Kufunga Mwezi"><input type="number" className="input" value={s.closeDay} onChange={(e) => setS({ ...s, closeDay: Number(e.target.value) })} /></Field>
        <Field label="Siku ya Auto-Submit SEC"><input type="number" className="input" value={s.autoSubmitDay} onChange={(e) => setS({ ...s, autoSubmitDay: Number(e.target.value) })} /></Field>
        <Field label="Mweka Hazina"><input className="input" value={s.treasurer} onChange={(e) => setS({ ...s, treasurer: e.target.value })} /></Field>
        <Field label="Mchungaji"><input className="input" value={s.pastor} onChange={(e) => setS({ ...s, pastor: e.target.value })} /></Field>
        <Field label="Katibu wa Baraza"><input className="input" value={s.boardSecretary} onChange={(e) => setS({ ...s, boardSecretary: e.target.value })} /></Field>
      </div>
    </div>
  );
}