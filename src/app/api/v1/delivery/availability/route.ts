import { availableOptions, availableSlots } from "@/lib/data/delivery";
import { jsonOk, handleError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
/** Zones et méthodes actives ; avec ?zoneId=&methodId= renvoie les créneaux réellement disponibles. */
export function GET(req: Request) {
  try {
    const sp = new URL(req.url).searchParams;
    const zoneId = Number(sp.get("zoneId"));
    const methodId = Number(sp.get("methodId"));
    if (zoneId && methodId) return jsonOk({ slots: availableSlots(zoneId, methodId) });
    return jsonOk(availableOptions());
  } catch (e) {
    return handleError(e);
  }
}
