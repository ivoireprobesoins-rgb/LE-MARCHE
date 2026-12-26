"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatXof } from "@/lib/rules/money";
import { btn, input, label } from "@/components/ui";

type Method = { id: number; code: string; label: string; mode: string; zoneId: number; feeXof: number; freeOverXof: number | null; minOrderXof: number };
type Quote = { lines: { productName: string; variantLabel: string; quantity: number; lineTotal: number }[]; quote: { subtotal: number; deliveryFee: number; discountTotal: number; taxTotal: number; grandTotal: number }; delivery: { method: string }; payment: { label: string } };
type Slot = { id: number; starts_at: string; ends_at: string; remaining: number };

export function CheckoutForm(props: {
  zones: { id: number; label: string }[];
  methods: Method[];
  payments: { code: string; label: string }[];
  prefill: { fullName: string; email: string; phone: string };
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [zoneId, setZoneId] = useState(props.zones[0]?.id ?? 0);
  const zoneMethods = useMemo(() => props.methods.filter((m) => m.zoneId === zoneId), [props.methods, zoneId]);
  const [methodCode, setMethodCode] = useState(zoneMethods[0]?.code ?? "");
  const method = zoneMethods.find((m) => m.code === methodCode) ?? zoneMethods[0];
  const isHome = method?.mode === "home";
  const isPickup = method?.mode === "pickup";
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotId, setSlotId] = useState<number | null>(null);
  const [paymentCode, setPaymentCode] = useState(props.payments[0]?.code ?? "");
  const [coupon, setCoupon] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [contact, setContact] = useState(props.prefill);
  const [address, setAddress] = useState({ recipient: props.prefill.fullName, phone: props.prefill.phone, city: "", district: "", addressLine: "", instructions: "" });

  useEffect(() => {
    if (!zoneId || !method || !isHome) { setSlots([]); setSlotId(null); return; }
    fetch(`/api/v1/delivery/availability?zoneId=${zoneId}&methodId=${method.id}`).then((r) => r.json()).then((d) => setSlots(d.slots ?? []));
  }, [zoneId, method?.id, isHome]); // eslint-disable-line react-hooks/exhaustive-deps

  const payload = () => ({
    checkout: { deliveryMethodCode: method?.code, zoneId, slotId: isHome ? slotId : null, paymentMethodCode: paymentCode, couponCode: coupon || null },
    contact: { fullName: contact.fullName, email: contact.email || undefined, phone: contact.phone },
    address: isPickup ? undefined : address,
  });

  async function refreshQuote() {
    setError(null);
    const res = await fetch("/api/v1/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload().checkout) });
    const data = await res.json();
    if (!res.ok) { setQuote(null); setError(data.error); return; }
    setQuote(data);
  }

  useEffect(() => { if (method) refreshQuote(); }, [zoneId, method?.code, slotId, paymentCode]); // eslint-disable-line react-hooks/exhaustive-deps

  async function place(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const key = crypto.randomUUID();
    const res = await fetch("/api/v1/orders", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(payload()) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "La commande n'a pas pu être créée.");
    if (data.paymentRedirect) return router.push(data.paymentRedirect);
    router.push(`/commande/confirmation/${data.orderNumber}`);
  }

  if (props.zones.length === 0) return <p className="rounded-2xl bg-white p-6">Aucune zone de livraison n'est ouverte pour le moment.</p>;

  return (
    <form onSubmit={place} className="grid gap-8 lg:grid-cols-[1fr_360px]" noValidate>
      <div className="space-y-8">
        <fieldset className="space-y-4 rounded-2xl bg-white p-5 shadow-card">
          <legend className="font-serif text-xl font-semibold">1. Vos coordonnées</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={label} htmlFor="fullName">Nom complet *</label><input id="fullName" required className={input} value={contact.fullName} onChange={(e) => setContact({ ...contact, fullName: e.target.value })} /></div>
            <div><label className={label} htmlFor="phone">Téléphone *</label><input id="phone" required inputMode="tel" placeholder="07 00 11 22 33" className={input} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className={label} htmlFor="email">E-mail (facultatif)</label><input id="email" type="email" className={input} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-2xl bg-white p-5 shadow-card">
          <legend className="font-serif text-xl font-semibold">2. Livraison</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="zone">Zone *</label>
              <select id="zone" className={input} value={zoneId} onChange={(e) => { const z = Number(e.target.value); setZoneId(z); setMethodCode(props.methods.find((m) => m.zoneId === z)?.code ?? ""); setSlotId(null); }}>
                {props.zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="method">Mode *</label>
              <select id="method" className={input} value={method?.code ?? ""} onChange={(e) => { setMethodCode(e.target.value); setSlotId(null); }}>
                {zoneMethods.map((m) => <option key={m.id} value={m.code}>{m.label} — {m.feeXof === 0 ? "gratuit" : formatXof(m.feeXof)}</option>)}
              </select>
            </div>
          </div>
          {isHome && (
            <div>
              <label className={label} htmlFor="slot">Créneau *</label>
              <select id="slot" className={input} value={slotId ?? ""} onChange={(e) => setSlotId(Number(e.target.value) || null)}>
                <option value="">Choisir un créneau</option>
                {slots.map((s) => <option key={s.id} value={s.id}>{new Date(s.starts_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" })} – {new Date(s.ends_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Abidjan" })}</option>)}
              </select>
              {slots.length === 0 && <p className="mt-1 text-sm text-ink-600">Aucun créneau disponible pour le moment.</p>}
            </div>
          )}
          {!isPickup && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={label} htmlFor="recipient">Destinataire *</label><input id="recipient" required className={input} value={address.recipient} onChange={(e) => setAddress({ ...address, recipient: e.target.value })} /></div>
              <div><label className={label} htmlFor="city">Ville *</label><input id="city" required className={input} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} /></div>
              <div><label className={label} htmlFor="district">Quartier</label><input id="district" className={input} value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} /></div>
              <div><label className={label} htmlFor="addressLine">Adresse précise *</label><input id="addressLine" required className={input} value={address.addressLine} onChange={(e) => setAddress({ ...address, addressLine: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className={label} htmlFor="instr">Indications pour le livreur</label><input id="instr" className={input} value={address.instructions} onChange={(e) => setAddress({ ...address, instructions: e.target.value })} /></div>
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl bg-white p-5 shadow-card">
          <legend className="font-serif text-xl font-semibold">3. Paiement</legend>
          {props.payments.map((p) => (
            <label key={p.code} className="flex cursor-pointer items-center gap-3 rounded-xl border border-cream-300 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
              <input type="radio" name="payment" value={p.code} checked={paymentCode === p.code} onChange={() => setPaymentCode(p.code)} />
              <span>{p.label}</span>
            </label>
          ))}
          <p className="text-xs text-ink-500">Aucune donnée de carte bancaire n'est saisie sur ce site.</p>
          <div>
            <label className={label} htmlFor="coupon">Code promotionnel</label>
            <div className="flex gap-2"><input id="coupon" className={input} value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} /><button type="button" className={btn.smallGhost} onClick={refreshQuote}>Appliquer</button></div>
          </div>
        </fieldset>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl bg-white p-5 shadow-card lg:sticky lg:top-24">
        <h2 className="font-serif text-xl font-semibold">Récapitulatif</h2>
        {quote ? (
          <>
            <ul className="space-y-1 text-sm">{quote.lines.map((l, i) => <li key={i} className="flex justify-between gap-2"><span>{l.quantity} × {l.productName} ({l.variantLabel})</span><span>{formatXof(l.lineTotal)}</span></li>)}</ul>
            <dl className="space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt>Sous-total</dt><dd>{formatXof(quote.quote.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Livraison</dt><dd>{quote.quote.deliveryFee ? formatXof(quote.quote.deliveryFee) : "Gratuite"}</dd></div>
              {quote.quote.discountTotal > 0 && <div className="flex justify-between text-brand-700"><dt>Réduction</dt><dd>−{formatXof(quote.quote.discountTotal)}</dd></div>}
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatXof(quote.quote.grandTotal)}</dd></div>
            </dl>
          </>
        ) : <p className="text-sm text-ink-600">Calcul du total…</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy || !quote || (isHome && !slotId)} className={`${btn.primary} w-full`}>{busy ? "Validation…" : "Valider la commande"}</button>
        <p className="text-xs text-ink-500">En validant, vous acceptez les conditions de vente. Le stock est réservé pendant la durée indiquée à l'étape de paiement.</p>
      </aside>
    </form>
  );
}
