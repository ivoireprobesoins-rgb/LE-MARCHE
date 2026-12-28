import { placeOrder, type PlaceOrderInput } from "@/lib/data/checkout";
import { currentUser, cartOwner } from "@/lib/server/session";
import { clientIp, handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
import { RateLimiter } from "@/lib/rules/security";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(10, 10 * 60_000);

/**
 * POST /api/v1/orders — crée la commande après revalidation complète côté serveur.
 * En-tête optionnel « Idempotency-Key » : une répétition ne crée jamais une seconde commande.
 */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    if (!limiter.consume(clientIp(req))) return jsonError(429, "Trop de commandes tentées. Patientez quelques minutes.");
    const body = await readJson<Omit<PlaceOrderInput, "userId" | "idempotencyKey">>(req);
    const user = await currentUser();
    const owner = await cartOwner();
    const result = placeOrder(owner, {
      ...body,
      checkout: { ...body.checkout, zoneId: Number(body.checkout.zoneId), slotId: body.checkout.slotId ? Number(body.checkout.slotId) : null },
      userId: user?.id ?? null,
      idempotencyKey: req.headers.get("idempotency-key")?.slice(0, 80) ?? null,
    });
    return jsonOk(result, result.alreadyPlaced ? 200 : 201);
  } catch (e) {
    return handleError(e);
  }
}
