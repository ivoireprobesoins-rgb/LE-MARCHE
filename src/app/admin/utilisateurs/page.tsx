import { requireStaff } from "@/lib/server/session";
import { listUsers, listRoles } from "@/lib/data/users";
import { Flash, Section, DataTable, btn } from "@/components/ui";
import { userRolesAction } from "../actions";
export const dynamic = "force-dynamic";

export default async function AdminUtilisateurs({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  await requireStaff("users.manage");
  const users = listUsers();
  const roles = listRoles();
  return (
    <div className="space-y-6">
      <Flash ok={sp.ok} err={sp.err} />
      <Section title="Utilisateurs et rôles" subtitle="Les droits sont vérifiés côté serveur pour chaque action. Chaque changement est journalisé.">
        <DataTable head={["Nom", "E-mail", "Rôles", "Modifier les rôles"]}>
          {users.map((u) => (
            <tr key={u.id} className="align-top">
              <td className="px-4 py-3">{u.full_name}{u.status !== "active" && <span className="ml-2 text-xs text-red-700">({u.status})</span>}</td>
              <td className="px-4 py-3">{u.email}</td>
              <td className="px-4 py-3">{u.roleList.join(", ") || "—"}</td>
              <td className="px-4 py-3">
                <form action={userRolesAction} className="flex flex-wrap items-center gap-3">
                  <input type="hidden" name="userId" value={u.id} />
                  {roles.map((r) => (
                    <label key={r.code} className="inline-flex items-center gap-1 text-xs"><input type="checkbox" name="roles" value={r.code} defaultChecked={u.roleList.includes(r.code)} />{r.label}</label>
                  ))}
                  <button className={btn.smallGhost}>Enregistrer</button>
                </form>
              </td>
            </tr>
          ))}
        </DataTable>
      </Section>
    </div>
  );
}
