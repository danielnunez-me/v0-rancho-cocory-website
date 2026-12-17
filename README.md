# Rancho Cocory — Monorepo CMS Headless

Sitio del parque recreativo Rancho Cocory (Higüey, RD) con frontend Next.js, PostgreSQL (Prisma) y CMS admin self-hosted (apto para Coolify).

## Estructura

```
apps/web/              → Frontend Next.js + API /api/*
apps/api/              → API Hono opcional para desarrollo local
packages/shared/       → Tipos Zod y contenido por defecto
packages/cms-server/   → Prisma, auth, contenido, CRM, storage
```

## Inicio rápido

```bash
pnpm install
cp .env.example .env
cp .env.example apps/web/.env.local

# Ajusta DATABASE_URL y arranca Postgres
pnpm db:deploy
pnpm db:seed

pnpm dev:web
```

- Sitio: http://localhost:3000
- Admin CMS: http://localhost:3000/admin
- Membresías: http://localhost:3000/mi-cuenta
- Tour operadores: http://localhost:3000/portal
- API CMS: http://localhost:3000/api/cms/*

## Auth

| Área | Cómo |
|------|------|
| `/admin` | Login email/password con roles `ADMIN` o `EDITOR` |
| Editor inline | Misma sesión staff (opcional `EDIT_KEY` en URL) |
| `/mi-cuenta` | Miembros (`MEMBER`) |
| `/portal` | Tour operadores (`TOUR_OPERATOR`) |

Seed por defecto: `ADMIN_EMAIL` / `ADMIN_PASSWORD` (ver `.env.example`).

## Almacenamiento

- `STORAGE_DRIVER=local` → archivos en `UPLOAD_DIR`, servidos en `/uploads/*`
- `STORAGE_DRIVER=s3` → MinIO / R2 / AWS (`S3_*` en `.env.example`)

## Scripts

```bash
pnpm dev:web     # Frontend + API integrada
pnpm dev:api     # API Hono opcional
pnpm db:generate # Prisma client
pnpm db:deploy   # Migraciones
pnpm db:seed     # Contenido + admin
pnpm build       # Build producción
```

## Deploy Coolify

Ver documentación del Project store:

- Arquitectura: `docs/arquitectura-migracion.md`
- Despliegue y migración Firebase→Postgres: `docs/despliegue-y-migracion.md`

## Loader

GIF optimizado en `apps/web/public/loader-video.gif` (preload en layout, mínimo ~1.3s, `sessionStorage` para revisitas).
