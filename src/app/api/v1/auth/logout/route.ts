import { cookies } from "next/headers";
import { logout } from "@/lib/data/users";
import { SESSION_COOKIE } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) logout(token);
    store.delete(SESSION_COOKIE);
    return jsonOk({ loggedOut: true });
  } catch (e) {
    return handleError(e);
  }
}
