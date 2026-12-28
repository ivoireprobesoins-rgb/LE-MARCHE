import Link from "next/link";

import type { ContentBlock } from "@/lib/rules/cms";
import { isSafeHref } from "@/lib/rules/cms";
import { listProducts } from "@/lib/data/catalog";
import { ProductGrid } from "@/components/site";

export function CmsBlocks({ blocks }: { blocks: ContentBlock[] }) {
  return <>{blocks.map((b, i) => <Block key={i} b={b} />)}</>;
}

function Block({ b }: { b: ContentBlock }) {
  switch (b.type) {
    case "heading":
      return b.level === 2 ? <h2 className="pt-4 font-serif text-2xl font-semibold">{b.text}</h2> : <h3 className="pt-2 text-xl font-semibold">{b.text}</h3>;
    case "paragraph":
      return <p className="leading-relaxed text-ink-800">{b.text}</p>;
    case "list":
      return <ul className="list-disc space-y-1 pl-6 text-ink-800">{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
    case "image":
      return <img src={b.url} alt={b.alt} className="w-full rounded-2xl" loading="lazy" />;
    case "button":
      return isSafeHref(b.href) ? <a href={b.href} className="inline-block rounded-xl bg-brand-500 px-5 py-3 font-semibold text-white">{b.label}</a> : null;
    case "faq":
      return (
        <div className="space-y-3">
          {b.items.map((f, i) => (
            <details key={i} className="rounded-xl bg-white p-4 shadow-card">
              <summary className="cursor-pointer font-semibold">{f.question}</summary>
              <p className="mt-2 text-ink-700">{f.answer}</p>
            </details>
          ))}
        </div>
      );
    case "productGrid": {
      const res = listProducts({ categorySlug: b.categorySlug, pageSize: b.limit });
      return <ProductGrid products={res.items} />;
    }
  }
}
