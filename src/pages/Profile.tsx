import { useState } from "react";
import { currentUser } from "../lib/auth";
import { useStore } from "../lib/useStore";
import { getChurch } from "../lib/churches";
import Field from "../components/Field";
import type { User } from "../types";

export default function Profile() {
  const me = currentUser();
  const [users, setUsers] = useStore<User[]>("users", []);
  const [pwd, setPwd] = useState("");
  const mine = users.find((u) => u.id === me?.id);
  const myChurch = getChurch(mine?.churchId);

  const changePassword = () => {
    if (!pwd || pwd.length < 4) return alert("Neno la siri liwe angalau herufi 4.");
    setUsers(users.map((u) => (u.id === me?.id ? { ...u, password: pwd } : u)));
    setPwd("");
    alert("Neno la siri limebadilishwa.");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="page-title">My Profile</h1>
      <div className="card flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-brand-600 text-white flex items-center justify-center text-2xl font-bold">
          {mine?.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div className="text-lg font-semibold">{mine?.name}</div>
          <div className="text-sm text-slate-500">@{mine?.username}</div>
          <div className="text-xs uppercase text-slate-400 mt-1">
            {mine?.role === "MTAa_PASTOR" ? "Mchungaji Mkuu wa Mtaa" : mine?.role}
            {myChurch && <span className="ml-2 normal-case">· {myChurch.name}</span>}
          </div>
        </div>
      </div>

      <div className="card space-y-3">
        <h3 className="font-semibold">Badilisha Neno la Siri</h3>
        <Field label="Neno Jipya la Siri">
          <input
            type="password"
            className="input"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
          />
        </Field>
        <button className="btn-primary" onClick={changePassword}>
          Hifadhi
        </button>
      </div>
    </div>
  );
}