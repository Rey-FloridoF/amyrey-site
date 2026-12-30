import 'dotenv/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

function resolveDatabaseUrl(): string | undefined {
  const value = process.env['DATABASE_URL'];
  if (!value) return undefined;
  if (value.includes('neon.tech') && !/[?&]sslmode=/.test(value)) {
    return `${value}${value.includes('?') ? '&' : '?'}sslmode=require`;
  }
  return value;
}

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection: resolveDatabaseUrl()!,
    },
  }),
});
