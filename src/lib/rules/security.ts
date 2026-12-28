import crypto from "node:crypto";

/** Politique de mot de passe : 10 caractères minimum, lettres et chiffres. */
export function passwordPolicyErrors(password: string): string[] {
  const errors: string[] = [];
  if (password.length < 10) errors.push("au moins 10 caractères");
  if (!/[A-Za-zÀ-ÿ]/.test(password)) errors.push("au moins une lettre");
  if (!/\d/.test(password)) errors.push("au moins un chiffre");
  if (password.length > 128) errors.push("128 caractères maximum");
  return errors;
}

/** Jeton de session aléatoire (256 bits) ; seul son hachage SHA-256 est stocké. */
export function newOpaqueToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** Empreinte d'une adresse IP pour la journalisation (jamais l'IP en clair). */
export function hashIp(ip: string | null | undefined, salt: string): string | null {
  if (!ip) return null;
  return crypto.createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

/** Retire les champs sensibles avant écriture dans le journal d'audit. */
const SENSITIVE_KEYS = /password|mot_de_passe|token|secret|otp|card|carte|cvv|pan|authorization|cookie/i;
export function redactForAudit<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((v) => redactForAudit(v)) as unknown as T;
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEYS.test(k) ? "[masqué]" : redactForAudit(v);
    }
    return out as T;
  }
  return value;
}

/** Limiteur de débit à fenêtre fixe, en mémoire (une instance par processus). */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(private limit: number, private windowMs: number) {}

  /** Renvoie false si la limite est atteinte. */
  consume(key: string, now = Date.now()): boolean {
    const current = this.hits.get(key);
    if (!current || current.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      this.sweep(now);
      return true;
    }
    current.count += 1;
    return current.count <= this.limit;
  }

  reset(key: string): void {
    this.hits.delete(key);
  }

  private sweep(now: number) {
    if (this.hits.size < 5000) return;
    for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
  }
}
