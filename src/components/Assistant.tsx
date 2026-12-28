"use client";
import { useState } from "react";
import Link from "next/link";

type Card = { title: string; slug: string; priceXof: number; referenceText: string; availability: string };
type Proposal = { id: number; items: { label: string; quantity: number; lineTotal: number }[]; total: number };
type Msg = { role: "user" | "assistant"; text: string; cards?: Card[]; proposal?: Proposal | null };

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("Aya");
  const [msgs, setMsgs] = useState<Msg[]>([]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/v1/assistant/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Assistant indisponible.");
      if (data.name) setName(data.name);
      setMsgs((m) => [...m, { role: "assistant", text: data.text, cards: data.cards, proposal: data.proposal }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: "assistant", text: err instanceof Error ? err.message : "Une erreur est survenue." }]);
    } finally {
      setBusy(false);
    }
  }

  async function confirm(proposalId: number) {
    setBusy(true);
    const res = await fetch("/api/v1/assistant/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ proposalId }) });
    const data = await res.json();
    setBusy(false);
    setMsgs((m) => [...m, { role: "assistant", text: res.ok ? "C'est fait : les produits sont dans votre panier." : data.error ?? "Impossible d'ajouter cette sélection." }]);
    if (res.ok) window.location.reload();
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <section aria-label="Assistant virtuel" className="flex h-[70vh] max-h-[560px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-soft">
          <header className="flex items-center justify-between bg-brand-500 px-4 py-3 text-white">
            <div><p className="font-semibold">{name}, assistante d'achat</p><p className="text-xs text-brand-100">Je ne modifie jamais votre panier sans votre accord.</p></div>
            <button onClick={() => setOpen(false)} className="rounded px-2 text-lg" aria-label="Fermer l'assistant">×</button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm" aria-live="polite">
            {msgs.length === 0 && <p className="text-ink-600">Bonjour ! Demandez-moi un produit, un budget ou l'état d'une commande.</p>}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : ""}>
                <div className={`inline-block max-w-[90%] rounded-2xl px-3 py-2 text-left ${m.role === "user" ? "bg-brand-500 text-white" : "bg-cream-200 text-ink-900"}`}>{m.text}</div>
                {m.cards?.map((c) => (
                  <Link key={c.slug} href={`/produits/${c.slug}`} className="mt-2 block rounded-xl border border-cream-300 p-2 hover:bg-cream-100">
                    <span className="font-semibold">{c.title}</span><br />
                    <span className="text-xs text-ink-600">{c.referenceText} · {c.availability}</span>
                  </Link>
                ))}
                {m.proposal && (
                  <div className="mt-2 rounded-xl border border-gold-400 bg-gold-100/40 p-3">
                    <p className="font-semibold">Sélection proposée</p>
                    <ul className="mt-1 space-y-0.5 text-xs">{m.proposal.items.map((it, j) => <li key={j}>{it.quantity} × {it.label}</li>)}</ul>
                    <p className="mt-1 font-semibold">Total : {m.proposal.total.toLocaleString("fr-FR")} FCFA</p>
                    <button disabled={busy} onClick={() => confirm(m.proposal!.id)} className="mt-2 w-full rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Oui, ajouter au panier</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-cream-300 p-3">
            <label htmlFor="assistant-input" className="sr-only">Votre message</label>
            <input id="assistant-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="Votre question…" className="flex-1 rounded-xl border border-cream-300 px-3 py-2 text-sm" />
            <button disabled={busy} className="rounded-xl bg-brand-500 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Envoyer</button>
          </form>
        </section>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded-full bg-gold-400 px-5 py-3 text-sm font-semibold text-ink-900 shadow-soft hover:bg-gold-300">
        {open ? "Fermer" : "Parler à l'assistante"}
      </button>
    </div>
  );
}
