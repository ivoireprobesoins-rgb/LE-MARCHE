/**
 * Initialise la base : migrations, rôles, catégories (48 familles du PRD), livraison, paiements,
 * contenus CMS, assistant et données de démonstration. Idempotent.
 * Usage : npm run db:setup
 */
import { getDb } from "../src/lib/db";
import { seedDatabase } from "../src/lib/seed-data";

async function main() {
  const db = getDb();
  const result = await seedDatabase(db, {
    demoAccounts: process.env.SEED_DEMO_ACCOUNTS !== "false",
    demoCatalog: process.env.SEED_DEMO_CATALOG !== "false",
  });
  console.log("Base prête :", result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
