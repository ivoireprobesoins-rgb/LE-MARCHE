import { listProducts, type ProductQuery } from "@/lib/data/catalog";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";

/** GET /api/v1/products?q=&category=&origin=local|imported&promo=1&inStock=1&sort=&page=&pageSize= */
export function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const query: ProductQuery = {
      q: sp.get("q") ?? undefined,
      categorySlug: sp.get("category") ?? undefined,
      origin: sp.get("origin") === "local" || sp.get("origin") === "imported" ? (sp.get("origin") as "local" | "imported") : undefined,
      promo: sp.get("promo") === "1",
      inStock: sp.get("inStock") === "1",
      sort: (sp.get("sort") as ProductQuery["sort"]) ?? undefined,
      page: Number(sp.get("page") ?? 1),
      pageSize: Number(sp.get("pageSize") ?? 24),
    };
    return jsonOk(listProducts(query));
  } catch (e) {
    return handleError(e);
  }
}
