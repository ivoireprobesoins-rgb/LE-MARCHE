"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatXof } from "@/lib/rules/money";

type Line = { itemId: number; productSlug: string; productName: string; variantLabel: string; quantity: number; unitPrice: number; lineTotal: number; available: boolean; problem: string | null };

export function CartEditor({ lines }: { lines: Line[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  async function update(itemId: number, quantity: number) {
    setError(null);
    const res = await fetch(`/api/v1/cart/items/${itemId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quantity }) });
    const data = await res.json();
    if (!res.ok) setError(data.error ?? "Mise à jour impossible.");
    router.refresh();
  }
  return (
    <div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <ul className="divide-y divide-cream-300 rounded-2xl bg-white shadow-card">
        {lines.map((l) => (
          <li key={l.itemId} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-[200px] flex-1">
              <a href={`/produits/${l.productSlug}`} className="font-semibold hover:text-brand-700">{l.productName}</a>
              <p className="text-sm text-ink-600">{l.variantLabel} · {formatXof(l.unitPrice)} l'unité</p>
              {(!l.available || l.problem) && <p className="text-sm text-red-700">{l.problem ?? "Non disponible"}</p>}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor={`q-${l.itemId}`} className="sr-only">Quantité de {l.productName}</label>
              <button className="h-9 w-9 rounded-lg border" onClick={() => update(l.itemId, Math.max(0, l.quantity - 1))} aria-label="Diminuer">−</button>
              <input id={`q-${l.itemId}`} type="number" min={0} value={l.quantity} onChange={(e) => update(l.itemId, Math.max(0, Number(e.target.value) || 0))} className="h-9 w-16 rounded-lg border text-center" />
              <button className="h-9 w-9 rounded-lg border" onClick={() => update(l.itemId, l.quantity + 1)} aria-label="Augmenter">+</button>
            </div>
            <p className="w-32 text-right font-semibold">{formatXof(l.lineTotal)}</p>
            <button onClick={() => update(l.itemId, 0)} className="text-sm text-red-700 hover:underline">Retirer</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
