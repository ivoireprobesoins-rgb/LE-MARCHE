import { simulateSandboxOutcome } from "@/lib/data/payments";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/**
 * Simulateur sandbox : n'existe que si PAYMENTS_SANDBOX_MODE=true (sinon 404).
 * Le résultat passe par le même traitement signé que le webhook réel.
 */
export async function POST(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    if (process.env.PAYMENTS_SANDBOX_MODE !== "true") return jsonError(404, "Introuvable.");
    const { ref } = await params;
    const body = await readJson<{ outcome: "success" | "failure" }>(req);
    if (body.outcome !== "success" && body.outcome !== "failure") return jsonError(422, "Résultat attendu : success ou failure.");
    const res = simulateSandboxOutcome(ref, body.outcome);
    if (res.status !== 200) return jsonError(res.status, res.detail);
    return jsonOk({ outcome: res.outcome });
  } catch (e) {
    return handleError(e);
  }
}
