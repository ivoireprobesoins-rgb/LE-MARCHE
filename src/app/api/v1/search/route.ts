import { listProducts } from "@/lib/data/catalog";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Recherche tolérante (accents, synonymes validés). */
export function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams.get("q") ?? "";
    return jsonOk(listProducts({ q, pageSize: 12 }));
  } catch (e) {
    return handleError(e);
  }
}
