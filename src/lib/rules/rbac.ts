/** Permissions et rôles initiaux (PRD §13.4). Contrôlées côté serveur à chaque action. */

export const PERMISSIONS: Record<string, string> = {
  "dashboard.view": "Voir le tableau de bord",
  "catalog.manage": "Gérer catégories, marques, produits et variantes",
  "import.manage": "Importer et valider le catalogue (CSV/XLSX)",
  "stock.manage": "Gérer stocks, lots, réceptions et ajustements",
  "orders.view": "Voir les commandes",
  "orders.manage": "Modifier le statut des commandes et la préparation",
  "promotions.manage": "Gérer promotions et coupons",
  "payments.view": "Consulter les paiements",
  "refunds.manage": "Déclencher un remboursement (action sensible)",
  "delivery.manage": "Gérer zones, méthodes, créneaux et livreurs",
  "customers.view": "Consulter les clients et réclamations",
  "cms.edit": "Modifier pages, bannières et menus (brouillons)",
  "cms.publish": "Publier, dépublier et restaurer une version",
  "assistant.manage": "Configurer l'assistant virtuel et les synonymes",
  "users.manage": "Gérer les utilisateurs et leurs rôles",
  "roles.manage": "Gérer les rôles et permissions",
  "reports.view": "Voir les rapports et exporter les données",
  "audit.view": "Consulter le journal d'audit",
  "settings.manage": "Modifier les paramètres du site",
};

export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_DEFINITIONS: { code: string; label: string; permissions: Permission[] | "*" }[] = [
  { code: "super_admin", label: "Super administrateur", permissions: "*" },
  {
    code: "admin",
    label: "Administrateur",
    permissions: ALL_PERMISSIONS.filter((p) => p !== "roles.manage" && p !== "refunds.manage"),
  },
  {
    code: "product_manager",
    label: "Gestionnaire produits / stock",
    permissions: ["dashboard.view", "catalog.manage", "import.manage", "stock.manage", "orders.view"],
  },
  {
    code: "sales_manager",
    label: "Gestionnaire commercial",
    permissions: ["dashboard.view", "promotions.manage", "orders.view", "orders.manage", "customers.view", "reports.view"],
  },
  {
    code: "accountant",
    label: "Comptable",
    permissions: ["dashboard.view", "payments.view", "orders.view", "reports.view", "audit.view"],
  },
  {
    code: "delivery_manager",
    label: "Responsable livraison",
    permissions: ["dashboard.view", "delivery.manage", "orders.view", "orders.manage"],
  },
  {
    code: "content_manager",
    label: "Responsable contenu",
    permissions: ["dashboard.view", "cms.edit", "cms.publish"],
  },
  {
    code: "customer_service",
    label: "Service client",
    permissions: ["dashboard.view", "customers.view", "orders.view", "assistant.manage"],
  },
];

export const CUSTOMER_ROLE = "customer";

/** Permissions effectives d'un ensemble de rôles. */
export function permissionsForRoles(roleCodes: string[]): Set<string> {
  const result = new Set<string>();
  for (const def of ROLE_DEFINITIONS) {
    if (!roleCodes.includes(def.code)) continue;
    if (def.permissions === "*") {
      ALL_PERMISSIONS.forEach((p) => result.add(p));
    } else {
      def.permissions.forEach((p) => result.add(p));
    }
  }
  return result;
}

export function hasPermission(granted: Set<string>, permission: Permission): boolean {
  return granted.has(permission);
}

export function isStaffRole(roleCodes: string[]): boolean {
  return roleCodes.some((c) => c !== CUSTOMER_ROLE);
}
