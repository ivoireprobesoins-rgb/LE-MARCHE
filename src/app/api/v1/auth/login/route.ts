import { cookies } from "next/headers";
import { login, AccountError } from "@/lib/data/users";
import { mergeGuestCart } from "@/lib/data/cart";
import { RateLimiter } from "@/lib/rules/security";
import { CART_COOKIE, SESSION_COOKIE, cookieOptions } from "@/lib/server/session";
import { clientIp, handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";

const limiter = new RateLimiter(5, 15 * 60_000);

/** POST /api/v1/auth/login { email, password, staffOnly? } — limité à 5 tentatives / 15 min par IP et e-mail. */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const body = await readJson<{ email?: string; password?: string; staffOnly?: boolean }>(req);
    const key = `${clientIp(req)}|${(body.email ?? "").toLowerCase()}`;
    if (!limiter.consume(key)) return jsonError(429, "Trop de tentatives. Réessayez dans quelques minutes.");
    if (!body.email || !body.password) throw new AccountError("E-mail et mot de passe requis.");
    const session = await login({ email: body.email, password: body.password, staffOnly: Boolean(body.staffOnly) });
    limiter.reset(key);
    const store = await cookies();
    const maxAge = Math.floor((Date.parse(session.expiresAt) - Date.now()) / 1000);
    store.set(SESSION_COOKIE, session.token, cookieOptions(maxAge));
    const guest = store.get(CART_COOKIE)?.value ?? null;
    mergeGuestCart(session.userId, guest);
    store.delete(CART_COOKIE);
    return jsonOk({ userId: session.userId, expiresAt: session.expiresAt });
  } catch (e) {
    return handleError(e);
  }
}
