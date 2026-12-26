import { updateCartItem } from "@/lib/data/cart";
import { cartOwner } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";

/** PATCH { quantity } : 0 supprime la ligne. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const { id } = await params;
    const body = await readJson<{ quantity: number }>(req);
    updateCartItem(await cartOwner(), Number(id), Number(body.quantity));
    return jsonOk({ updated: true });
  } catch (e) {
    return handleError(e);
  }
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const { id } = await params;
    updateCartItem(await cartOwner(), Number(id), 0);
    return jsonOk({ deleted: true });
  } catch (e) {
    return handleError(e);
  }
}
