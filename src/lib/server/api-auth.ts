import { currentUser } from "./session";
import type { Permission } from "../rules/rbac";
import type { SessionUser } from "../data/users";

/** Contrôle d'accès pour les routes API d'administration (aucune confiance dans le navigateur). */
export async function requireApiPermission(permission: Permission): Promise<{ ok: true; user: SessionUser } | { ok: false; status: number; message: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, status: 401, message: "Connexion requise." };
  if (!user.permissions.has(permission)) return { ok: false, status: 403, message: "Permission insuffisante." };
  return { ok: true, user };
}
