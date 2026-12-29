import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath =
  process.env.DATABASE_URL || path.join(process.cwd(), "data", "amyrey.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Conexión SQLite local.
// En Vercel, si se define DATABASE_URL como URL de Postgres, el panel de
// Vercel toma el control; aquí mantenemos el comportamiento comprobado.
const sqlite = new Database(dbPath, {});
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export * from "./schema";