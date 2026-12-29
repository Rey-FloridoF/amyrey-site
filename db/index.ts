import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath =
  process.env.DATABASE_URL || path.join(process.cwd(), "data", "amyrey.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Reutiliza la conexión durante el HMR de desarrollo para evitar abrir múltiples handles.
const globalForDb = globalThis as unknown as {
  __amyreySqlite?: Database.Database;
};

export const sqlite = globalForDb.__amyreySqlite ?? new Database(dbPath);

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

if (process.env.NODE_ENV !== "production") {
  globalForDb.__amyreySqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
export * from "./schema";
