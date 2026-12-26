import { getInvoice, getOrderByNumber, getOrderHistory, getOrderItems, getOrderPayments } from "@/lib/data/orders";
import { currentUser } from "@/lib/server/session";
import { handleError, jsonError, jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Détail d'une commande : uniquement pour son propriétaire (ou personnel autorisé). */
export async function GET(_req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  try {
    const user = await currentUser();
    if (!user) return jsonError(401, "Connexion requise.");
    const { orderNumber } = await params;
    const order = getOrderByNumber(orderNumber);
    if (!order || (order.user_id !== user.id && !user.permissions.has("orders.view"))) return jsonError(404, "Commande introuvable.");
    return jsonOk({
      orderNumber: order.order_number,
      status: order.status,
      paymentStatus: order.payment_status,
      total: order.grand_total,
      items: getOrderItems(order.id),
      history: getOrderHistory(order.id),
      payments: getOrderPayments(order.id).map((p) => ({ reference: p.provider_reference, status: p.status, amount: p.amount })),
      invoice: getInvoice(order.id)?.invoice_number ?? null,
    });
  } catch (e) {
    return handleError(e);
  }
}
