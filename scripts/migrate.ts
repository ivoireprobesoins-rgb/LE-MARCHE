/** Applique les migrations SQL en attente (et synchronise rôles et permissions). Usage : npm run db:migrate */
import { getDb, getDbPath } from "../src/lib/db";

const db = getDb();
const count = db.prepare("SELECT COUNT(*) AS n FROM schema_migrations").get() as { n: number };
console.log(`Base : ${getDbPath()} — ${count.n} migration(s) appliquée(s).`);
