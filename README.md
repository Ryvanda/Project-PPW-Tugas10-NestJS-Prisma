# Ryco Spices — Fullstack REST API + PostgreSQL + Prisma ORM (Tugas Bab 10 PPW)

## 1. Deskripsi Proyek & Arsitektur
**Ryco Spices** adalah platform perdagangan digital fullstack untuk eksportir rempah Indonesia yang menghubungkan petani rempah di Kepulauan Maluku & Sulawesi dengan importir B2B internasional.

Repository ini (`Project-PPW-Tugas10-NestJS-Prisma`) merupakan kelanjutan langsung dari **`Project-PPW-Tugas9-NestJS`** (Bab 9: NestJS MVC dengan penyimpanan in-memory/array). Pada **Bab 10**, seluruh penyimpanan data backend telah dimigrasikan secara permanen ke **PostgreSQL** menggunakan **Prisma ORM v7** (`@prisma/adapter-pg`):

1. **`ryco-backend` (Backend REST API — NestJS v12 + Prisma ORM v7 + PostgreSQL)**:
   - Terhubung ke basis data PostgreSQL lokal (`ryco_spices_db`) melalui **`PrismaService`** (`src/prisma/prisma.service.ts`) sebagai global provider (`PrismaModule`).
   - Model utama **`Sample`** (`prisma/schema.prisma` → tabel `public.samples`) dengan migrasi awal (`npx prisma migrate dev --name init`) serta indeks pada `status`, `commodity`, `country`, dan unique constraint pada `tracking_awb`.
   - **`SamplesService`** direfactor penuh dari penyimpanan array menjadi query Prisma Client (`create`, `findMany`, `findUnique`, `findFirst`, `update`, `delete`, `$transaction`) **tanpa mengubah satu baris pun pada `SamplesController`** (`src/samples/samples.controller.ts`).
   - **Bonus Query Lanjutan (Bab 10)**: Ditambahkan `SamplesStatsController` yang menyediakan:
     - `GET /samples/stats` — statistik agregasi menggunakan Prisma `count()`, `groupBy()` (per `status`, `commodity`, `country`), dan `aggregate()` (`_sum` & `_avg` berat sampel).
     - `GET /samples/filter` — filter multi-kolom berbasis Prisma `where` (`status`, `commodity`, `country`, `requiresCoa`, `minWeightGrams` dengan operator `gte`).
2. **`ryco-sample-portal` (Aplikasi 2 — Internal B2B Sample Tracking Portal, React + Vite)**:
   - Terhubung langsung ke `http://localhost:3000/samples`, mendukung CRUD penuh yang tersimpan permanen di PostgreSQL.
3. **`ryco-spices-react` (Aplikasi 1 — Public B2B Export Website, React Router DOM)**:
   - Website korporasi 5 halaman (Home, About, Products, News, Contact).

---

## 2. Struktur Direktori

```text
Project-PPW-Tugas10-NestJS-Prisma/
├── README.md                              # Dokumentasi utama & screenshot verifikasi Bab 10
├── .gitignore                             # Mengabaikan node_modules, dist, .env, generated client
├── docs/
│   └── screenshots/                       # Screenshot setiap tahapan & tampilan Desktop/Mobile
│
├── ryco-backend/                          # Backend NestJS + Prisma ORM + PostgreSQL (Port 3000)
│   ├── .env.example                       # Template konfigurasi DATABASE_URL PostgreSQL
│   ├── prisma.config.ts                   # Konfigurasi Prisma 7 CLI (schema, migrations, seed)
│   ├── prisma/
│   │   ├── schema.prisma                  # Model Sample (mapping ke tabel public.samples)
│   │   ├── seed.ts                        # Seed 4 data sampel B2B awal ke PostgreSQL
│   │   └── migrations/
│   │       └── 20261208121050_init/       # Migrasi SQL awal (CREATE TABLE samples + indexes)
│   ├── requests/
│   │   └── samples.http                   # Koleksi request REST Client (CRUD, stats, filter, error)
│   ├── src/
│   │   ├── main.ts                        # dotenv/config + Global ValidationPipe + CORS
│   │   ├── app.module.ts                  # Root module (PrismaModule + SamplesModule)
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts           # Global PrismaModule
│   │   │   └── prisma.service.ts          # PrismaService (PrismaClient + PrismaPg adapter)
│   │   └── samples/
│   │       ├── constants/                 # Opsi komoditas/grade/status & data seed awal
│   │       ├── dto/                       # CreateSampleDto & UpdateSampleDto (class-validator)
│   │       ├── entities/                  # Sample entity model
│   │       ├── samples.controller.ts      # Controller Bab 9 (TIDAK DIUBAH)
│   │       ├── samples-stats.controller.ts# Bonus Bab 10: /samples/stats & /samples/filter
│   │       ├── samples.service.ts         # Service CRUD & query lanjutan via PrismaService
│   │       └── samples.module.ts
│   └── test/                              # E2E tests termasuk uji persistensi pasca-restart
│
├── ryco-sample-portal/                    # Internal B2B Sample Tracking Portal (Port 5174)
└── ryco-spices-react/                     # Public B2B Export Website (Port 5173)
```

---

## 3. Spesifikasi Model Prisma & REST API

### Model Utama: `Sample` (`prisma/schema.prisma`)
Dipetakan ke tabel PostgreSQL `public.samples` dengan tipe data beragam (`String`, `Int`, `Boolean`, `DateTime`):
- **Identitas & Buyer**: `id` (`@id`), `buyerName`, `companyName`, `email`, `phone`
- **Tujuan & Kurir**: `country`, `city`, `postalCode`, `shippingAddress`, `courierService`, `trackingAwb` (`@unique`)
- **Komoditas & Lab**: `commodity`, `grade`, `sampleWeight`, `weightGrams` (`Int`), `requiresCoa` (`Boolean`), `packagingType`
- **Lifecycle & Audit**: `dispatchNotes`, `requestDate`, `status`, `createdAt`, `updatedAt`

### Daftar Endpoint REST API
| Method | Endpoint | Query Prisma | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/samples` | `findMany` (`where` + `orderBy`) | `200 OK` | Daftar sampel (dukung filter `?status=` & `?commodity=`) |
| `GET` | `/samples/:id` | `findUnique` | `200 OK` / `404` | Detail satu sampel berdasarkan ID |
| `POST` | `/samples` | `findFirst` + `create` | `201 Created` / `400` / `409` | Tambah sampel baru (validasi DTO + cek duplikat AWB/Pending) |
| `PATCH` | `/samples/:id` | `findUnique` + `update` | `200 OK` / `404` / `409` | Perbarui status/catatan sampel secara permanen |
| `DELETE` | `/samples/:id` | `findUnique` + `delete` | `200 OK` / `404` | Hapus sampel dari PostgreSQL |
| `POST` | `/samples/reset` | `$transaction` (`deleteMany` + `createMany`) | `200 OK` | Memulihkan 4 data seed awal ke PostgreSQL |
| `GET` | `/samples/stats` | `count`, `groupBy`, `aggregate` | `200 OK` | *(Bonus)* Statistik jumlah total, COA, berat total/rata-rata, per status/komoditas/negara |
| `GET` | `/samples/filter` | `findMany` (`where` multi-field + `gte`) | `200 OK` | *(Bonus)* Filter lanjutan (`status`, `commodity`, `country`, `requiresCoa`, `minWeightGrams`) |

---

## 4. Panduan Instalasi & Menjalankan Proyek

### Prasyarat
- Node.js >= 18 (diuji pada v26.13.1) & npm
- PostgreSQL lokal berjalan di `127.0.0.1:5432`

### Langkah 1: Siapkan Basis Data PostgreSQL & `.env`
```bash
psql -h 127.0.0.1 -U postgres -c "CREATE DATABASE ryco_spices_db;"
cd ryco-backend
cp .env.example .env
```

### Langkah 2: Install Dependensi, Migrasi Prisma & Seed Awal
```bash
cd ryco-backend
npm install
npx prisma migrate dev --name init
npx prisma db seed
```

### Langkah 3: Jalankan Backend & Frontend Secara Bersamaan
**Terminal 1 — NestJS + Prisma Backend (Port 3000):**
```bash
cd ryco-backend
npm run start:dev
```

**Terminal 2 — Internal Sample Portal (Port 5174):**
```bash
cd ryco-sample-portal
npm install
npm run dev -- --port 5174
```

### Langkah 4: Jalankan Build, Lint, Unit Test & E2E Test
```bash
cd ryco-backend
npm run build
npm run lint
npm test
npm run test:e2e
```

---

## 5. Screenshot Verifikasi (Setiap Tahapan + Tampilan Desktop & Mobile)

### Tahap 1: Setup PostgreSQL Lokal & Struktur Tabel `samples`
![PostgreSQL Database Setup](docs/screenshots/01_postgresql_database_setup.png)

### Tahap 2 & 3: Migrasi Awal Prisma (`prisma migrate dev`), Seeding & Verifikasi Data Tabel
![Prisma Migrate and Seed](docs/screenshots/02_prisma_migrate_and_seed.png)

### Tahap 4 & 6: REST API CRUD (`POST`) & Endpoint Query Lanjutan (`/samples/stats` & `/samples/filter`)
![API CRUD and Advanced Queries](docs/screenshots/03_api_crud_and_advanced_query.png)

### Tahap 5: Bukti Persistensi Permanen CRUD Setelah Server Di-Restart (`POST` → Restart → `GET` → `PATCH` → `psql` → `DELETE`)
![Persistence After Restart](docs/screenshots/04_persistence_after_restart.png)

### Tampilan Desktop (1440×980) — Monitoring Dashboard & Form Input Terhubung PostgreSQL
![Desktop Monitoring Dashboard](docs/screenshots/05_desktop_monitoring_dashboard.png)

![Desktop Sample Form](docs/screenshots/06_desktop_sample_form.png)

### Tampilan Mobile (390×844) — Responsive Dashboard & Form Permintaan Sampel
<p align="center">
  <img src="docs/screenshots/07_mobile_monitoring_dashboard.png" alt="Mobile Monitoring Dashboard" width="360" />
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/08_mobile_sample_form.png" alt="Mobile Sample Form" width="360" />
</p>
