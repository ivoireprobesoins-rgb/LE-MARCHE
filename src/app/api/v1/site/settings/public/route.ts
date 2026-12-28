import { getMenu, getSiteSettings } from "@/lib/data/settings";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export function GET() {
  try {
    const { legalName, siteName, phone, email, address, hours, currency, countryCode } = getSiteSettings();
    return jsonOk({ siteName, legalName, phone, email, address, hours, currency, countryCode, menu: getMenu() });
  } catch (e) {
    return handleError(e);
  }
}
