# Amyrey

App de pareja hecha con Next.js 16, Prisma 8 y PostgreSQL.

## Desarrollo local

1. Copia `.env.example` a `.env.local` y configura `DATABASE_URL` apuntando a tu PostgreSQL local (`amyreydb`, puerto 5432) y las credenciales de Cloudinary.
2. Instala dependencias: `npm install`
3. Crea/actualiza las tablas: `npm run db:init` (o `npm run db:deploy` si ya está inicializada)
4. Arranca: `npm run dev`

## Despliegue en Vercel + Neon

El repositorio ya incluye `vercel.json`, así que **al hacer push a GitHub Vercel despliega automáticamente** y el build inicializa/verifica el esquema en Neon (`prisma db init`, idempotente).

### Variables de entorno en Vercel (Project Settings → Environment Variables)

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Cadena **directa** de Neon, con `?sslmode=require` (ej. `postgresql://USUARIO:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`) |
| `DATABASE_URL_UNPOOLED` | Opcional: misma URL directa si usas la integración de Neon en Vercel; el build la prefiere para migrar |
| `CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary |
| `CLOUDINARY_API_KEY` | API key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary |
| `CLOUDINARY_FOLDER` | Carpeta de subidas (por defecto `amyrey`) |

> Usa la conexión **directa** de Neon (sin `-pooler`) en `DATABASE_URL`: Prisma 8 fija `DateStyle=ISO` al abrir cada conexión y el pooler en modo transacción puede descartar esa opción. El cliente limita el pool a 1 conexión por instancia de función en Vercel.

### Primera puesta en marcha

La base de datos de Neon empieza vacía. Tras el primer deploy, abre `/setup` en tu dominio de Vercel para crear las dos cuentas y la fecha de inicio. Si prefieres conservar los datos de tu PostgreSQL local, exporta los datos con `pg_dump --data-only` y restáuralos en Neon (cargando `users` antes de las tablas con foreign keys).

### Cambios futuros al esquema

Edita `prisma/contract.prisma`, ejecuta `npm run db:contract` y commitea `prisma/contract.json` y `prisma/contract.d.ts`. En el siguiente deploy, `prisma db init` aplicará automáticamente los cambios **aditivos** (nuevas tablas/columnas). Para cambios que renombren, cambien tipos o borren columnas, ejecuta manualmente `npm run db:deploy` contra Neon o `prisma db update --db "$DATABASE_URL_UNPOOLED"` antes de desplegar.

## Scripts útiles

- `npm run db:contract` — regenera `prisma/contract.json` y `prisma/contract.d.ts`
- `npm run db:init` — inicializa la BD según el contrato
- `npm run db:deploy` — aplica el contrato sin avanzar el ref (ideal para CI/Vercel)
- `npm run db:verify` — comprueba que esquema y firma coinciden
- `npm run db:studio` — abre Prisma Studio
