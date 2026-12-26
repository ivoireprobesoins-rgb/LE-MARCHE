import type { Metadata } from "next";
import { PageTitle } from "@/components/site";
import { Card } from "@/components/ui";
import { LoginForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Administration · connexion", robots: { index: false, follow: false } };
export default function AdminLogin() {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Espace équipe" intro="Accès réservé au personnel. Vos actions sont journalisées." />
      <Card><LoginForm staffOnly /></Card>
    </div>
  );
}
