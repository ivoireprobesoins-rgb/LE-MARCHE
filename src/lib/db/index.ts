import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { MIGRATIONS } from "./schema";
import { ALL_PERMISSIONS, PERMISSIONS, ROLE_DEFINITIONS } from "../rules/rbac";

const globalForDb = globalThis as unknown as { __lmcmDb?: DatabaseSync; __lmcmTxDepth?: number };

export function getDbPath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "le-marche.db");
}

/** Ouvre une base SQLite, active les contraintes et applique les migrations en attente. */
export function openDatabase(file: string): DatabaseSync {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  if (file !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  migrate(db);
  bootstrapRbac(db);
  return db;
}

/** Synchronise les permissions et rôles initiaux (idempotent). */
export function bootstrapRbac(db: DatabaseSync): void {
  db.exec("BEGIN IMMEDIATE");
  try {
    const insPerm = db.prepare("INSERT INTO permissions (code, description) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET description = excluded.description");
    for (const code of Object.keys(PERMISSIONS)) insPerm.run(code, PERMISSIONS[code]);
    const insRole = db.prepare("INSERT INTO roles (code, label) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET label = excluded.label");
    db.prepare("INSERT OR IGNORE INTO roles (code, label) VALUES ('customer', 'Client')").run();
    for (const def of ROLE_DEFINITIONS) insRole.run(def.code, def.label);
    db.prepare("DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE code IN (SELECT value FROM json_each(?)))").run(
      JSON.stringify(ROLE_DEFINITIONS.map((d) => d.code)),
    );
    const linkStmt = db.prepare(
      "INSERT OR IGNORE INTO role_permissions (role_id, permission_id) SELECT r.id, p.id FROM roles r, permissions p WHERE r.code = ? AND p.code = ?",
    );
    for (const def of ROLE_DEFINITIONS) {
      const perms = def.permissions === "*" ? ALL_PERMISSIONS : def.permissions;
      for (const p of perms) linkStmt.run(def.code, p);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/** Connexion partagée du processus (Next.js peut recharger les modules en développement). */
export function getDb(): DatabaseSync {
  if (!globalForDb.__lmcmDb) globalForDb.__lmcmDb = openDatabase(getDbPath());
  return globalForDb.__lmcmDb;
}

export function closeDb(): void {
  globalForDb.__lmcmDb?.close();
  globalForDb.__lmcmDb = undefined;
}

export function migrate(db: DatabaseSync): string[] {
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)");
  const applied = new Set(
    (db.prepare("SELECT version FROM schema_migrations").all() as { version: number }[]).map((r) => r.version),
  );
  const done: string[] = [];
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(m.sql);
      db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(
        m.version,
        m.name,
        new Date().toISOString(),
      );
      db.exec("COMMIT");
      done.push(m.name);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  return done;
}

/** Requête paramétrée renvoyant toutes les lignes. */
export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

/** Requête paramétrée renvoyant la première ligne ou undefined. */
export function one<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

/** Exécute une requête d'écriture et renvoie le nombre de lignes modifiées et l'identifiant inséré. */
export function run(sql: string, ...params: SQLInputValue[]): { changes: number; lastId: number } {
  const res = getDb().prepare(sql).run(...params);
  return { changes: Number(res.changes), lastId: Number(res.lastInsertRowid) };
}

/**
 * Transaction atomique. Les appels imbriqués rejoignent la transaction parente.
 * Toute exception annule l'ensemble des écritures.
 */
export function tx<T>(fn: () => T): T {
  const db = getDb();
  if ((globalForDb.__lmcmTxDepth ?? 0) > 0) return fn();
  db.exec("BEGIN IMMEDIATE");
  globalForDb.__lmcmTxDepth = 1;
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    globalForDb.__lmcmTxDepth = 0;
  }
}

export const nowIso = () => new Date().toISOString();
export const bool = (v: boolean | number | undefined | null) => (v ? 1 : 0);
