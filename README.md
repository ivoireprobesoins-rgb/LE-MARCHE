# LE MARCHÉ CHEZ MOI

Plateforme e-commerce (épicerie locale et importée) pour la Côte d'Ivoire : catalogue, panier serveur, commande avec revalidation, paiement vérifié par webhook, suivi, facture, back-office par rôles, CMS, assistant d'achat « Aya » et import catalogue CSV/Excel.

Interface en français, montants entiers en FCFA (XOF).

## Démarrage local

Prérequis : **Node.js ≥ 22.13** (module `node:sqlite` intégré).

```bash
npm ci
cp .env.example .env        # puis remplacer les secrets (openssl rand -hex 32)
npm run db:setup            # migration + données de démonstration
npm run dev                 # http://localhost:3000
```

Comptes de démonstration (domaine `lemarchechezmoi.ci`, créés par `db:seed` si `SEED_DEMO_ACCOUNTS=true`) :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Super administrateur | admin@lemarchechezmoi.ci | Admin@2026! |
| Contenu | contenu@lemarchechezmoi.ci | Contenu@2026! |
| Stock | stock@lemarchechezmoi.ci | Stock@2026! |
| Client | client@lemarchechezmoi.ci | Client@2026! |

Back-office : `/admin/connexion`. Ces comptes sont à désactiver ou changer hors démonstration.

Codes promotionnels de démonstration : `BIENVENUE10` (-10 % dès 10 000 FCFA), `FAMILLE1500` (-1 500 FCFA dès 20 000 FCFA).

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` / `build` / `start` | Serveur de développement, build de production, démarrage |
| `npm run typecheck` | `tsc --noEmit` (TypeScript strict) |
| `npm test` | Tests unitaires des règles métier et parcours d'intégration (base temporaire) |
| `npm run db:migrate` | Applique les migrations SQLite |
| `npm run db:seed` | Données de référence (48 familles, zones, paiements, CMS, produits démo) |
| `npm run db:setup` | `db:migrate` puis `db:seed` |

## Architecture

Monolithe modulaire Next.js 15 (App Router) + TypeScript strict + Tailwind CSS.

```
src/
  app/                 pages publiques, espace client, /admin, routes API /api/v1
  components/          composants d'interface (panier, paiement, assistant, admin)
  lib/
    rules/             logique pure, sans accès base : argent, unités, prix, stock,
                       commandes, paiements, RBAC, CMS, import, sécurité, assistant
    data/              accès base et orchestration (catalogue, panier, commandes,
                       paiements, stock, livraison, CMS, import, audit, rapports)
    db/                connexion node:sqlite, migrations (schema.ts), helpers
    server/            cookies de session, requireStaff, réponses HTTP, CSRF d'origine
    seed-data.ts       données de référence idempotentes
tests/                 tests node:test (rules-*, integration)
scripts/               migrate.ts, seed.ts
```

### Écarts avec le TRD

- **Persistance** : Prisma a été remplacé par `node:sqlite` (module intégré de Node 22). Le moteur Prisma n'était pas téléchargeable dans l'environnement de réalisation. Le schéma SQL est dans `src/lib/db/schema.ts`. Le fichier de base est `DATABASE_PATH` (par défaut `./data/le-marche.db`).
- **Production** : `docker-compose.yml` conserve PostgreSQL et Redis comme cible de production. Le portage de la couche `data/` vers PostgreSQL reste à faire avant mise en production.
- **Authentification** : `src/lib/server/session.ts` (cookies httpOnly, `requireStaff(permission)`, `requireCustomer`) remplace un module `auth.ts` séparé.

## Règles métier clés

- **Prix et stock recalculés côté serveur** à chaque devis et à chaque commande (transaction unique).
- **Stock** : réservation à la commande ; libération à l'annulation ou à l'expiration (`PAYMENT_RESERVATION_MINUTES`, 30 min) ; sortie FEFO à l'engagement de la commande ; tous les mouvements sont tracés.
- **Unités** : 1 L n'est jamais assimilé à 1 kg. Le prix de référence est affiché par kg, g, L, cl ou ml selon le produit.
- **Paiement** : seul le webhook signé (HMAC-SHA256, horodatage, idempotence par identifiant d'événement) confirme un paiement. Le retour navigateur ne suffit jamais. Un paiement reçu sur une commande annulée déclenche une demande de remboursement, confirmée par une personne autorisée. Aucune donnée de carte n'est saisie ni stockée.
- **Sandbox** : `PAYMENTS_SANDBOX_MODE=true` active le simulateur (`/paiement/simulation/[ref]`) uniquement en local et en recette.
- **Factures** : émises à la confirmation, numérotation séquentielle par année, snapshot immuable.
- **Zones** : seules les villes couvertes peuvent être activées (Abidjan active par défaut).
- **Assistant** : aucun ajout au panier sans confirmation explicite (`/api/v1/assistant/confirm`). Les propositions expirent après 30 minutes. Il ne répond qu'à partir des données réelles du catalogue.
- **CMS** : seule la version publiée est servie au public. Texte structuré uniquement (pas de HTML libre), historique et restauration.
- **Import catalogue** : modèle CSV téléchargeable, contrôle des colonnes et des unités, détection des doublons SKU et code-barres, rapport, prévisualisation, confirmation explicite, journal.
- **Audit** : opérations sensibles journalisées avec masquage des secrets.

## API `/api/v1`

Lecture publique : `health`, `categories`, `products`, `products/[slug]`, `search`, `brands`, `promotions`, `delivery/availability`, `site/pages/[slug]` (publié seulement), `site/settings/public`.

Client : `auth/login|logout|register`, `me/addresses`, `me/orders/[orderNumber]`, `cart`, `cart/items`, `cart/items/[id]`, `cart/apply-coupon`, `checkout/quote` (sans réservation), `orders` (avec en-tête `Idempotency-Key`), `orders/[orderNumber]/status?phone=`, `payments/[ref]`.

Prestataires : `webhooks/payments/[provider]` (corps brut signé, `X-Timestamp`, `X-Signature`).

Administration (permission vérifiée côté serveur) : `admin/products/import/template|validate|commit`, `admin/reports/orders`.

Les réponses réussies renvoient la ressource ; les erreurs renvoient `{ "error": "message en français" }`.

## Variables d'environnement

Voir `.env.example`. Les secrets (`SESSION_SECRET`, `PAYMENT_WEBHOOK_SECRET`) doivent être générés aléatoirement et ne jamais être committés. `SEED_DEMO_ACCOUNTS` et `PAYMENTS_SANDBOX_MODE` doivent valoir `false` en production.

## Tests

```bash
npm test
```

Les tests d'intégration créent une base temporaire dans le dossier système et couvrent le parcours complet : catalogue, panier, devis, commande, paiement, webhook, assistant, import et CMS.
