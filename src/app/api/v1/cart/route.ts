import { getCartLines, resolveCart } from "@/lib/data/cart";
import { cartOwner } from "@/lib/server/session";
import { handleError, jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const cart = resolveCart(await cartOwner(), { create: false });
    const lines = cart ? getCartLines(cart.id) : [];
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    return jsonOk({ lines, subtotal, currency: "XOF" });
  } catch (e) {
    return handleError(e);
  }
}
