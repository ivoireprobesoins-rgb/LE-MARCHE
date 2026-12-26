import type { ContentBlock } from "../rules/cms";

/** Texte brut d'un contenu CMS (pour résumés, méta-descriptions). */
export function blocksToText(blocks: ContentBlock[], max = 220): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.type === "paragraph" || b.type === "heading") parts.push(b.text);
    if (b.type === "list") parts.push(b.items.join(", "));
  }
  const text = parts.join(" ");
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
