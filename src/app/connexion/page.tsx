import type { Metadata } from "next";
import { PageTitle } from "@/components/site";
import { Card } from "@/components/ui";
import { LoginForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Connexion" };
export default async function Connexion({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/compte";
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Connexion" />
      <Card><LoginForm next={next} /></Card>
    </div>
  );
}
