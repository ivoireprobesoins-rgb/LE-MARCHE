import { processWebhook } from "@/lib/data/payments";
import { handleError, jsonError, jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/**
 * Webhook prestataire : corps brut, signature HMAC-SHA256 dans X-Signature,
 * horodatage dans X-Timestamp. Aucune session ni cookie n'est requis (appel serveur à serveur).
 */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const { provider } = await params;
    const rawBody = await req.text();
    if (rawBody.length > 16_384) return jsonError(413, "Charge trop volumineuse.");
    const res = processWebhook({
      provider,
      rawBody,
      timestamp: req.headers.get("x-timestamp"),
      signature: req.headers.get("x-signature"),
    });
    if (res.status !== 200) return jsonError(res.status, res.detail);
    return jsonOk({ outcome: res.outcome });
  } catch (e) {
    return handleError(e);
  }
}
