"use client";
import { useState } from "react";
import { btn } from "@/components/ui";
export function SandboxPay({ reference }: { reference: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  async function run(outcome: "success" | "failure") {
    const res = await fetch(`/api/v1/payments/sandbox/${encodeURIComponent(reference)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ outcome }) });
    const data = await res.json();
    setMsg(res.ok ? "Résultat enregistré. Vous pouvez suivre votre commande." : data.error ?? "Échec de la simulation.");
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button className={btn.primary} onClick={() => run("success")}>Simuler un succès</button>
        <button className={btn.danger} onClick={() => run("failure")}>Simuler un échec</button>
      </div>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}
