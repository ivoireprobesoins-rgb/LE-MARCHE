import { previewCoupon } from "@/lib/data/checkout";
import { cartOwner } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Vérifie un code promotionnel sur le panier courant (aucune réservation). */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const body = await readJson<{ code: string }>(req);
    return jsonOk(previewCoupon(await cartOwner(), body.code ?? ""));
  } catch (e) {
    return handleError(e);
  }
}
