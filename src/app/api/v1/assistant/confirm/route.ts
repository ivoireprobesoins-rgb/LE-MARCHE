import { cookies } from "next/headers";
import { confirmCartProposal, openAssistantSession } from "@/lib/data/assistant";
import { currentUser, ASSISTANT_COOKIE, CART_COOKIE, cookieOptions } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";

/** POST /api/v1/assistant/confirm { proposalId } — seule voie d'ajout au panier par l'assistant. */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const body = await readJson<{ proposalId: number }>(req);
    const store = await cookies();
    const user = await currentUser();
    const session = openAssistantSession({ userId: user?.id ?? null, guestToken: null, anonymousToken: store.get(ASSISTANT_COOKIE)?.value ?? null });
    if (session.newAnonymousToken) store.set(ASSISTANT_COOKIE, session.newAnonymousToken, cookieOptions(60 * 60 * 24 * 30));
    const res = confirmCartProposal(session.sessionId, Number(body.proposalId), {
      userId: user?.id ?? null,
      guestToken: store.get(CART_COOKIE)?.value ?? null,
    });
    if (res.newGuestToken) store.set(CART_COOKIE, res.newGuestToken, cookieOptions(60 * 60 * 24 * 30));
    return jsonOk(res);
  } catch (e) {
    return handleError(e);
  }
}
