import { listCategories } from "@/lib/data/catalog";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    return jsonOk(listCategories());
  } catch (e) {
    return handleError(e);
  }
}
