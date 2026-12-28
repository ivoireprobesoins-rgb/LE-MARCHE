import { quoteCheckout, type CheckoutOptions } from "@/lib/data/checkout";
import { cartOwner } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** POST /api/v1/checkout/quote — recalcule prix, stock, livraison et coupon sans rien réserver. */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const body = await readJson<CheckoutOptions>(req);
    return jsonOk(quoteCheckout(await cartOwner(), { ...body, zoneId: Number(body.zoneId), slotId: body.slotId ? Number(body.slotId) : null }));
  } catch (e) {
    return handleError(e);
  }
}
