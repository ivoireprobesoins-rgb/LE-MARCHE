"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatXof } from "@/lib/rules/money";
import { btn } from "@/components/ui";

type V = { id: number; label: string; netLabel: string; effectivePriceXof: number; priceXof: number; salePriceXof: number | null; referencePriceXof: number; referenceUnit: string; sellable: number };

export function AddToCart({ variants }: { variants: V[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState(variants[0]?.id ?? 0);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const v = variants.find((x) => x.id === selected);
  if (!v) return <p className="rounded-xl bg-red-50 p-4 text-red-800">Ce produit n'est plus proposé à la vente.</p>;
  const out = v.sellable <= 0;

  async function add() {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/v1/cart/items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variantId: v!.id, quantity: qty }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error ?? "Ajout impossible." });
    setMsg({ ok: true, text: "Ajouté au panier." });
    router.refresh();
  }

  return (
    <div className="space-y-4 rounded-2xl bg-white p-5 shadow-card">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Format</legend>
        <div className="flex flex-wrap gap-2">
          {variants.map((x) => (
            <label key={x.id} className={`cursor-pointer rounded-xl border px-3 py-2 text-sm ${x.id === selected ? "border-brand-500 bg-brand-50" : "border-cream-300"}`}>
              <input type="radio" className="sr-only" name="variant" value={x.id} checked={x.id === selected} onChange={() => { setSelected(x.id); setQty(1); }} />
              {x.label} — {formatXof(x.effectivePriceXof)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="text-3xl font-bold text-brand-700">{formatXof(v.effectivePriceXof)}</p>
        {v.salePriceXof && <p className="text-sm text-ink-500 line-through">{formatXof(v.priceXof)}</p>}
        <p className="text-sm text-ink-600">Prix de référence : {formatXof(v.referencePriceXof)} / {v.referenceUnit}</p>
        <p className={`mt-1 text-sm font-semibold ${out ? "text-red-700" : v.sellable <= 5 ? "text-gold-700" : "text-brand-700"}`}>
          {out ? "Rupture de stock" : v.sellable <= 5 ? `Stock limité (${v.sellable})` : "Disponible"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="qty" className="text-sm font-medium">Quantité</label>
        <input id="qty" type="number" min={1} max={Math.max(1, Math.min(v.sellable, 99))} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-24 rounded-xl border border-cream-300 px-3 py-2" />
        <button type="button" disabled={out || busy} onClick={add} className={btn.primary}>{busy ? "Ajout…" : "Ajouter au panier"}</button>
      </div>
      {msg && <p role="status" className={msg.ok ? "text-sm text-brand-700" : "text-sm text-red-700"}>{msg.text}</p>}
    </div>
  );
}
