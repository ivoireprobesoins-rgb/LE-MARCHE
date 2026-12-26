import { jsonOk } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  return jsonOk({ status: "ok", service: "le-marche-chez-moi", time: new Date().toISOString() });
}
