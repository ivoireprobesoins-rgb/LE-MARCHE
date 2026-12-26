import { validateImportFile } from "@/lib/data/imports";
import { requireApiPermission } from "@/lib/server/api-auth";
import { handleError, jsonError, jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** POST multipart (champ « file ») : analyse et validation, aucune donnée catalogue modifiée. */
export async function POST(req: Request) {
  try {
    const auth = await requireApiPermission("import.manage");
    if (!auth.ok) return jsonError(auth.status, auth.message);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError(422, "Fichier manquant (champ « file »).");
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = validateImportFile(auth.user.id, file.name, buffer);
    return jsonOk(result);
  } catch (e) {
    return handleError(e);
  }
}
