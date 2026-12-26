import { getProductBySlug } from "@/lib/data/catalog";
import { jsonError, jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const product = getProductBySlug(slug);
    return product ? jsonOk(product) : jsonError(404, "Produit introuvable.");
  } catch (e) {
    return handleError(e);
  }
}
