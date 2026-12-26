import { registerCustomer } from "@/lib/data/users";
import { RateLimiter } from "@/lib/rules/security";
import { clientIp, handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(10, 60 * 60_000);
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    if (!limiter.consume(clientIp(req))) return jsonError(429, "Trop de créations de compte. Réessayez plus tard.");
    const body = await readJson<{ email: string; fullName: string; phone?: string; password: string }>(req);
    const id = await registerCustomer(body);
    return jsonOk({ userId: id }, 201);
  } catch (e) {
    return handleError(e);
  }
}
