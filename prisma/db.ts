import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

// Neon exige TLS. Si la URL es de Neon y no trae sslmode, lo añadimos.
function resolveDatabaseUrl(): string | undefined {
  const value = process.env['DATABASE_URL'];
  if (!value) return undefined;
  if (value.includes('neon.tech') && !/[?&]sslmode=/.test(value)) {
    return `${value}${value.includes('?') ? '&' : '?'}sslmode=require`;
  }
  return value;
}

export const db = postgres({
  contract,
  url: resolveDatabaseUrl()!,
  poolOptions: {
    // En Vercel cada instancia de función abre como máximo una conexión.
    max: process.env['VERCEL'] ? 1 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 20_000,
  },
});
