import { NextResponse } from "next/server";
import { AccountError } from "../data/users";
import { CartError } from "../data/cart";
import { CheckoutError } from "../data/checkout";
import { ImportError } from "../data/imports";
import { MoneyError } from "../rules/money";
import { UnitError } from "../rules/units";
import { InvalidTransitionError } from "../rules/orders";

/** Succès : le corps est la ressource elle-même (pas d'enveloppe). */
export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

/** Erreur : { error: "message lisible en français" }. */
export function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json(details === undefined ? { error: message } : { error: message, details }, { status });
}

const KNOWN = [AccountError, CartError, CheckoutError, ImportError, MoneyError, UnitError, InvalidTransitionError];

/** Traduit les erreurs métier en réponses HTTP lisibles (aucune trace interne exposée). */
export function handleError(error: unknown) {
  if (KNOWN.some((k) => error instanceof k)) return jsonError(422, (error as Error).message);
  if (error instanceof Error && /UNIQUE constraint failed|FOREIGN KEY constraint failed|CHECK constraint failed/.test(error.message)) {
    return jsonError(409, "Conflit de données : cette opération n'a pas pu être appliquée.");
  }
  console.error("[api]", error);
  return jsonError(500, "Erreur interne. Veuillez réessayer.");
}

/** Protection CSRF : pour les requêtes avec cookies, l'origine doit correspondre à l'hôte. */
export function sameOriginOk(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "inconnue";
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new AccountError("Requête JSON invalide.");
  }
}
