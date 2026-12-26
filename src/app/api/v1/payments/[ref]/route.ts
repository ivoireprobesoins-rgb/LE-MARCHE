import { getPaymentAttempt } from "@/lib/data/payments";
import { handleError, jsonError, jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Statut normalisé d'une tentative de paiement (lecture seule, aucune donnée sensible). */
export async function GET(_req: Request, { params }: { params: Promise<{ ref: string }> }) {
  try {
    const { ref } = await params;
    const a = getPaymentAttempt(ref);
    return a ? jsonOk({ reference: a.provider_reference, status: a.status, amount: a.amount, currency: a.currency_code }) : jsonError(404, "Paiement introuvable.");
  } catch (e) {
    return handleError(e);
  }
}
