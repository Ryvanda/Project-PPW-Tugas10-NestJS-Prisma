# ryco-backend — NestJS REST API + PostgreSQL + Prisma ORM

Backend REST API untuk platform B2B **Ryco Spices**, dibangun dengan **NestJS v12**, **PostgreSQL**, dan **Prisma ORM v7** (`@prisma/adapter-pg`).

## Fitur Utama (Bab 10)
- **PostgreSQL Persistence (`ryco_spices_db`)** dengan model `Sample` (`prisma/schema.prisma`) yang dipetakan ke tabel `public.samples`.
- **`PrismaService` (`src/prisma/prisma.service.ts`)** sebagai global provider (`PrismaModule`) yang mengelola lifecycle koneksi (`$connect` / `$disconnect`).
- **Controller Unchanged (`src/samples/samples.controller.ts`)**: Refactor penyimpanan dari array in-memory (Bab 9) ke Prisma Client dilakukan penuh di `SamplesService` tanpa mengubah `SamplesController`.
- **Advanced Query Endpoints (`src/samples/samples-stats.controller.ts`)**:
  - `GET /samples/stats` — Prisma `count()`, `groupBy()`, dan `aggregate()`.
  - `GET /samples/filter` — Prisma multi-field `where` (`status`, `commodity`, `country`, `requiresCoa`, `minWeightGrams`).

## Quick Start
```bash
cp .env.example .env
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run start:dev
```

## Pengujian
```bash
npm run build
npm run lint
npm test
npm run test:e2e
```
