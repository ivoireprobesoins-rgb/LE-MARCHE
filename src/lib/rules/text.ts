/** Normalise un texte pour la recherche : minuscules, sans accents, espaces simplifiés. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Slug URL-compatible à partir d'un libellé. */
export function slugify(input: string): string {
  return normalizeText(input).replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

/** Découpe un texte normalisé en mots significatifs (ignore les mots très courts). */
export function tokenize(input: string): string[] {
  return normalizeText(input)
    .split(/[\s-]+/)
    .filter((t) => t.length >= 2);
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

/** Téléphone ivoirien : 10 chiffres (format local 07/05/01…) ou +225 suivi de 10 chiffres. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/[\s.\-()]/g, "");
  if (/^\+225\d{10}$/.test(digits)) return digits;
  if (/^225\d{10}$/.test(digits)) return `+${digits}`;
  if (/^\d{10}$/.test(digits)) return `+225${digits}`;
  return null;
}
