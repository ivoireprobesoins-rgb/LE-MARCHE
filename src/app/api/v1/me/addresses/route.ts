import { addAddress, listAddresses } from "@/lib/data/users";
import { currentUser } from "@/lib/server/session";
import { handleError, jsonError, jsonOk, readJson, sameOriginOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return jsonError(401, "Connexion requise.");
    return jsonOk(listAddresses(user.id));
  } catch (e) {
    return handleError(e);
  }
}
export async function POST(req: Request) {
  try {
    if (!sameOriginOk(req)) return jsonError(403, "Origine refusée.");
    const user = await currentUser();
    if (!user) return jsonError(401, "Connexion requise.");
    const b = await readJson<{ label: string; recipient: string; phone: string; city: string; district?: string; addressLine: string; instructions?: string }>(req);
    if (!b.recipient?.trim() || !b.addressLine?.trim() || !b.city?.trim()) return jsonError(422, "Destinataire, ville et adresse sont obligatoires.");
    const id = addAddress(user.id, { ...b, label: b.label?.trim() || "Adresse" });
    return jsonOk({ id }, 201);
  } catch (e) {
    return handleError(e);
  }
}
