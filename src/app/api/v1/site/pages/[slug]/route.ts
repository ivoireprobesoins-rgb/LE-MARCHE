import { getPublishedPage } from "@/lib/data/cms";
import { jsonError, jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Renvoie uniquement la version publiée (jamais le brouillon). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const page = getPublishedPage(slug);
    return page ? jsonOk(page) : jsonError(404, "Page introuvable.");
  } catch (e) {
    return handleError(e);
  }
}
