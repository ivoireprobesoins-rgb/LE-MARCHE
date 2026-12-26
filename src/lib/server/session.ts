import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "../data/users";
import type { Permission } from "../rules/rbac";
import type { CartOwner } from "../data/cart";

export const SESSION_COOKIE = "lmcm_session";
export const CART_COOKIE = "lmcm_cart";
export const ASSISTANT_COOKIE = "lmcm_assistant";

export const cookieOptions = (maxAgeSeconds?: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  ...(maxAgeSeconds ? { maxAge: maxAgeSeconds } : {}),
});

export async function currentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return getSessionUser(store.get(SESSION_COOKIE)?.value ?? null);
}

export async function cartOwner(): Promise<CartOwner> {
  const store = await cookies();
  const user = getSessionUser(store.get(SESSION_COOKIE)?.value ?? null);
  return { userId: user?.id ?? null, guestToken: store.get(CART_COOKIE)?.value ?? null };
}

/** Accès back-office : redirige vers la connexion admin si non connecté, vers l'accueil admin sinon. */
export async function requireStaff(permission?: Permission): Promise<SessionUser> {
  const user = await currentUser();
  if (!user || !user.isStaff) redirect("/admin/connexion");
  if (permission && !user.permissions.has(permission)) redirect("/admin?err=" + encodeURIComponent("Accès refusé : permission insuffisante."));
  return user;
}

/** Espace client : redirige vers la connexion. */
export async function requireCustomer(next: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return user;
}
