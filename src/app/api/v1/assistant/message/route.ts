import { cookies } from "next/headers";
import { getAssistantSettings, handleMessage, openAssistantSession } from "@/lib/data/assistant";
import { RateLimiter } from "@/lib/rules/security";
import { currentUser, ASSISTANT_COOKIE, cookieOptions } from "@/lib/server/session";
import { clientIp, handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(30, 60_000);

/** POST /api/v1/assistant/message { message } — réponses construites à partir des outils métier. */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    if (!limiter.consume(clientIp(req))) return jsonError(429, "Trop de messages. Patientez une minute.");
    const settings = getAssistantSettings();
    if (!settings.enabled) return jsonError(503, "L'assistant est temporairement indisponible.");
    const body = await readJson<{ message: string }>(req);
    const message = (body.message ?? "").trim();
    if (!message || message.length > 500) return jsonError(422, "Message entre 1 et 500 caractères.");
    const store = await cookies();
    const user = await currentUser();
    const session = openAssistantSession({ userId: user?.id ?? null, guestToken: null, anonymousToken: store.get(ASSISTANT_COOKIE)?.value ?? null });
    if (session.newAnonymousToken) store.set(ASSISTANT_COOKIE, session.newAnonymousToken, cookieOptions(60 * 60 * 24 * 30));
    const { reply } = handleMessage(session.sessionId, message, { userId: user?.id ?? null });
    return jsonOk({ name: settings.name, ...reply });
  } catch (e) {
    return handleError(e);
  }
}
