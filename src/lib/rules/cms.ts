import { z } from "zod";

/**
 * Contenu CMS : uniquement des blocs structurés autorisés (aucun HTML ni JavaScript saisi).
 * Le rendu React échappe tout le texte ; les liens sont restreints aux chemins internes et https.
 */

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const safeHref = z
  .string()
  .max(500)
  .refine((v) => (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/.test(v), {
    message: "le lien doit commencer par / (interne) ou https://",
  });

export const safeImageUrl = z
  .string()
  .max(500)
  .refine((v) => (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/.test(v), {
    message: "l'image doit être une URL https ou un chemin interne",
  });

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), level: z.union([z.literal(2), z.literal(3)]), text: z.string().trim().min(1).max(200) }),
  z.object({ type: z.literal("paragraph"), text: z.string().trim().min(1).max(5000) }),
  z.object({ type: z.literal("list"), items: z.array(z.string().trim().min(1).max(500)).min(1).max(50) }),
  z.object({ type: z.literal("image"), url: safeImageUrl, alt: z.string().trim().min(1).max(200) }),
  z.object({ type: z.literal("button"), label: z.string().trim().min(1).max(60), href: safeHref }),
  z.object({
    type: z.literal("faq"),
    items: z.array(z.object({ question: z.string().trim().min(1).max(300), answer: z.string().trim().min(1).max(2000) })).min(1).max(50),
  }),
  z.object({
    type: z.literal("productGrid"),
    categorySlug: z.string().regex(SLUG),
    limit: z.number().int().min(1).max(12),
  }),
]);

export type ContentBlock = z.infer<typeof blockSchema>;
export const contentSchema = z.object({ blocks: z.array(blockSchema).min(1).max(200) });

export function validateBlocks(input: unknown): { ok: true; blocks: ContentBlock[] } | { ok: false; errors: string[] } {
  const parsed = contentSchema.safeParse({ blocks: input });
  if (parsed.success) return { ok: true, blocks: parsed.data.blocks };
  return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "contenu"} : ${i.message}`) };
}

/**
 * Éditeur simple sans code : texte balisé minimal, un bloc par ligne ou par paragraphe.
 *   ## Titre         → titre niveau 2        ### Sous-titre → niveau 3
 *   - élément        → liste (lignes consécutives)
 *   ![alt](url)      → image                  [Libellé](/lien) → bouton
 *   ::produits:slug-categorie  → grille de produits (limite 8)
 *   Q: question / R: réponse (lignes consécutives) → FAQ
 *   Toute autre ligne contiguë → paragraphe
 */
export function parseEditorText(source: string): ContentBlock[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ContentBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let faq: { question: string; answer: string }[] = [];
  let pendingQuestion: string | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
    if (list.length) blocks.push({ type: "list", items: list });
    list = [];
    if (faq.length) blocks.push({ type: "faq", items: faq });
    faq = [];
    pendingQuestion = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const q = /^Q:\s*(.+)$/.exec(line);
    const a = /^R:\s*(.+)$/.exec(line);
    if (q) {
      if (paragraph.length || list.length) flush();
      pendingQuestion = q[1];
      continue;
    }
    if (a && pendingQuestion !== null) {
      faq.push({ question: pendingQuestion, answer: a[1] });
      pendingQuestion = null;
      continue;
    }
    if (line.startsWith("### ")) {
      flush();
      blocks.push({ type: "heading", level: 3, text: line.slice(4) });
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ type: "heading", level: 2, text: line.slice(3) });
    } else if (line.startsWith("- ")) {
      if (paragraph.length) {
        blocks.push({ type: "paragraph", text: paragraph.join(" ") });
        paragraph = [];
      }
      list.push(line.slice(2));
    } else if (/^!\[([^\]]*)\]\(([^)]+)\)$/.test(line)) {
      flush();
      const m = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line)!;
      blocks.push({ type: "image", alt: m[1] || "Image", url: m[2] });
    } else if (/^\[([^\]]+)\]\(([^)]+)\)$/.test(line)) {
      flush();
      const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(line)!;
      blocks.push({ type: "button", label: m[1], href: m[2] });
    } else if (line.startsWith("::produits:")) {
      flush();
      blocks.push({ type: "productGrid", categorySlug: line.slice("::produits:".length).trim(), limit: 8 });
    } else {
      if (list.length) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Reconvertit des blocs en texte éditable (aller-retour pour l'éditeur). */
export function blocksToEditorText(blocks: ContentBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        out.push(`${b.level === 2 ? "##" : "###"} ${b.text}`);
        break;
      case "paragraph":
        out.push(b.text);
        break;
      case "list":
        out.push(b.items.map((i) => `- ${i}`).join("\n"));
        break;
      case "image":
        out.push(`![${b.alt}](${b.url})`);
        break;
      case "button":
        out.push(`[${b.label}](${b.href})`);
        break;
      case "faq":
        out.push(b.items.map((i) => `Q: ${i.question}\nR: ${i.answer}`).join("\n"));
        break;
      case "productGrid":
        out.push(`::produits:${b.categorySlug}`);
        break;
    }
    out.push("");
  }
  return out.join("\n").trimEnd();
}

/** Lien : chemin interne ou https uniquement. */
export function isSafeHref(href: string): boolean {
  return safeHref.safeParse(href).success;
}
