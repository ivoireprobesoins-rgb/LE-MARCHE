import { findOrderForTracking, getOrderHistory } from "@/lib/data/orders";
import { handleError, jsonError, jsonOk } from "@/lib/server/http";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/rules/orders";
import { RateLimiter } from "@/lib/rules/security";
import { clientIp } from "@/lib/server/http";
export const dynamic = "force-dynamic";
const limiter = new RateLimiter(20, 10 * 60_000);

/** GET /api/v1/orders/:orderNumber/status?phone= — suivi public (numéro + téléphone du client). */
export async function GET(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  try {
    const { orderNumber } = await params;
    const phone = new URL(req.url).searchParams.get("phone") ?? "";
    if (!limiter.consume(`${clientIp(req)}|${orderNumber}`)) return jsonError(429, "Trop de demandes. Réessayez plus tard.");
    const order = findOrderForTracking(orderNumber, phone);
    if (!order) return jsonError(404, "Commande introuvable avec ces informations.");
    return jsonOk({
      orderNumber: order.order_number,
      status: order.status,
      statusLabel: ORDER_STATUS_LABELS[order.status as OrderStatus],
      paymentStatus: order.payment_status,
      total: order.grand_total,
      history: getOrderHistory(order.id).map((h) => ({ status: h.new_status, at: h.created_at })),
    });
  } catch (e) {
    return handleError(e);
  }
}
