import { useStore } from "../../lib/useStore";
import Table from "../../components/Table";
import type { User } from "../../types";

const seed: User[] = [
  { id: "u1", username: "treasurer", password: "treasurer", name: "Mweka Hazina", role: "TREASURER" },
  { id: "u2", username: "pastor", password: "pastor", name: "Mchungaji", role: "PASTOR" },
  { id: "u3", username: "assistant", password: "assistant", name: "Msaidizi", role: "ASSISTANT" },
  { id: "u4", username: "auditor", password: "auditor", name: "Mkaguzi", role: "AUDITOR" },
];

export default function Users() {
  const [users] = useStore<User[]>("users", seed);
  return (
    <div className="space-y-4">
      <h1 className="page-title">Watumiaji</h1>
      <Table head={["Username", "Jina", "Ruhusa"]}>
        {users.map((u) => (
          <tr key={u.id} className="border-t">
            <td className="p-2">{u.username}</td>
            <td className="p-2">{u.name}</td>
            <td className="p-2">{u.role}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}