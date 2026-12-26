import Link from "next/link";
import type { ReactNode } from "react";
import { requireStaff } from "@/lib/server/session";

const NAV: { href: string; label: string; perm: string }[] = [
  { href: "/admin", label: "Tableau de bord", perm: "dashboard.view" },
  { href: "/admin/catalogue", label: "Catalogue", perm: "catalog.manage" },
  { href: "/admin/import", label: "Import", perm: "import.manage" },
  { href: "/admin/commandes", label: "Commandes", perm: "orders.view" },
  { href: "/admin/stock", label: "Stock", perm: "stock.manage" },
  { href: "/admin/cms", label: "Contenus", perm: "cms.edit" },
  { href: "/admin/livraison", label: "Livraison & paiements", perm: "delivery.manage" },
  { href: "/admin/rapports", label: "Rapports", perm: "reports.view" },
  { href: "/admin/utilisateurs", label: "Utilisateurs", perm: "users.manage" },
  { href: "/admin/audit", label: "Journal", perm: "audit.view" },
];

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  const items = NAV.filter((n) => user.permissions.has(n.perm));
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="space-y-4 rounded-2xl bg-ink-900 p-4 text-sm text-cream-100 lg:h-fit">
        <p className="font-semibold">Espace équipe</p>
        <p className="text-xs text-cream-300">{user.fullName} · {user.roles.join(", ") || "sans rôle"}</p>
        <nav aria-label="Administration" className="flex flex-col gap-1">
          {items.map((i) => <Link key={i.href} href={i.href} className="rounded-lg px-3 py-2 hover:bg-white/10">{i.label}</Link>)}
        </nav>
      </aside>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}

