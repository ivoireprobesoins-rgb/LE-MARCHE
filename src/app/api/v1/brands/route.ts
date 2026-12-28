import { listBrands } from "@/lib/data/catalog";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    return jsonOk(listBrands());
  } catch (e) {
    return handleError(e);
  }
}
