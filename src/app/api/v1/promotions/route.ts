import { listProducts } from "@/lib/data/catalog";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    return jsonOk(listProducts({ promo: true, sort: "prix_asc", pageSize: 60 }));
  } catch (e) {
    return handleError(e);
  }
}
