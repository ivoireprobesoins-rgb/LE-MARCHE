import { addToCart, CartError } from "@/lib/data/cart";
import { cartOwner, CART_COOKIE, cookieOptions } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
import { cookies } from "next/headers";
export const dynamic = "force-dynamic";

/** POST /api/v1/cart/items { variantId, quantity } — le prix est relu côté serveur. */
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const body = await readJson<{ variantId: number; quantity?: number }>(req);
    const owner = await cartOwner();
    const res = addToCart(owner, Number(body.variantId), Number(body.quantity ?? 1));
    if (res.newGuestToken) {
      const store = await cookies();
      store.set(CART_COOKIE, res.newGuestToken, cookieOptions(60 * 60 * 24 * 30));
    }
    return jsonOk({ added: true });
  } catch (e) {
    if (e instanceof CartError) return jsonError(422, e.message);
    return handleError(e);
  }
}
