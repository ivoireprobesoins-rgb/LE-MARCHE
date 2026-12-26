import { notFound } from "next/navigation";
import { getPaymentAttempt } from "@/lib/data/payments";
import { isSandboxEnabled } from "@/lib/data/checkout";
import { Card } from "@/components/ui";
import { PageTitle, Price } from "@/components/site";
import { SandboxPay } from "@/components/SandboxPay";
export const dynamic = "force-dynamic";

/** Page de paiement simulé (sandbox uniquement). Le résultat final vient du webhook, pas de cette page. */
export default async function Simulation({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if (!isSandboxEnabled()) notFound();
  const a = getPaymentAttempt(ref);
  if (!a) notFound();
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Paiement de test (sandbox)" intro="Environnement de recette : aucun argent réel n'est débité." />
      <Card className="space-y-4">
        <p>Référence : <strong>{a.provider_reference}</strong></p>
        <p>Montant : <Price amount={a.amount} /></p>
        <p>Statut : {a.status}</p>
        {a.status === "pending" ? <SandboxPay reference={a.provider_reference} /> : <p className="text-sm">Ce paiement est déjà traité.</p>}
      </Card>
    </div>
  );
}
