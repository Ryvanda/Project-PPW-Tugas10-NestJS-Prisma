# Ryco Spices — Backend API (`ryco-backend`)

Backend REST API berbasis **NestJS v12 (TypeScript / ESM)** dengan struktur **MVC (Model–View/DTO–Controller–Service)** untuk mengelola data utama aplikasi **Ryco Spices**, yaitu **Sample Request (`Sample`)** pada sistem pelacakan pengiriman sampel ekspor rempah B2B.

---

## 1. Struktur MVC & Direktori

```text
ryco-backend/
├── requests/
│   └── samples.http                           # Koleksi request VS Code REST Client (GET, POST, PATCH, DELETE + error cases)
├── src/
│   ├── main.ts                                # Bootstrap aplikasi, CORS, & Global ValidationPipe
│   ├── app.module.ts                          # Root module yang mengimpor SamplesModule
│   └── samples/
│       ├── constants/
│       │   └── sample-options.constant.ts     # Daftar konstanta komoditas, grade, ukuran sampel, status, & parseWeightGrams()
│       ├── dto/
│       │   ├── create-sample.dto.ts           # Validasi class-validator untuk operasi POST /samples
│       │   └── update-sample.dto.ts           # PartialType(CreateSampleDto) untuk operasi PATCH /samples/:id
│       ├── entities/
│       │   └── sample.entity.ts               # Entity/Model Sample dengan tipe data bervariasi
│       ├── samples.controller.ts              # Controller REST (GET, POST, PATCH, DELETE) dengan Dependency Injection
│       ├── samples.controller.spec.ts         # Unit test SamplesController
│       ├── samples.service.ts                 # Business logic CRUD in-memory + NotFoundException & ConflictException
│       ├── samples.service.spec.ts            # Unit test SamplesService
│       └── samples.module.ts                  # Feature module resource samples
└── test/
    ├── app.e2e-spec.ts                        # E2E test root endpoint
    └── samples.e2e-spec.ts                    # E2E test CRUD, ValidationPipe (400), NotFound (404), Conflict (409)
```

---

## 2. Entity `Sample` (`src/samples/entities/sample.entity.ts`)

Merepresentasikan dokumen permintaan sampel ekspor B2B dengan tipe data bervariasi (`string`, `number`, `boolean`, `Date`, dan union `SampleStatus`):

| Field | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `string` | Identifier unik berurutan (`SMPL-101`, `SMPL-102`, ...) |
| `buyerName` | `string` | Nama PIC / Buyer importir |
| `companyName` | `string` | Nama perusahaan importir |
| `email` | `string` | Email bisnis importir |
| `phone` | `string` | Nomor telepon / WhatsApp PIC |
| `country` | `string` | Negara tujuan ekspor |
| `city`, `postalCode` | `string` | Kota & kode pos tujuan |
| `shippingAddress` | `string` | Alamat lengkap pengiriman kurir internasional |
| `courierService`, `trackingAwb` | `string` | Layanan kurir (DHL/FedEx) & nomor Airway Bill (AWB) |
| `commodity`, `grade`, `sampleWeight` | `string` | Jenis komoditas rempah, grade kualitas, & label ukuran paket |
| `weightGrams` | `number` | Berat sampel dalam gram (`250`, `500`, `1000`, `2000`) |
| `requiresCoa` | `boolean` | Penanda kebutuhan Certificate of Analysis (COA) lab ekspor |
| `packagingType`, `dispatchNotes` | `string` | Spesifikasi kemasan & catatan QC/logistik |
| `requestDate` | `string` | Tanggal permintaan format ISO (`YYYY-MM-DD`) |
| `status` | `SampleStatus` | `'Pending Review'` \| `'Shipped / Dispatched'` \| `'Delivered'` |
| `createdAt`, `updatedAt` | `Date` | Timestamp pembuatan dan pembaruan terakhir |

---

## 3. Daftar Endpoint REST API

| Method | Endpoint | Handler Controller | Deskripsi | Status Sukses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/samples` | `findAll(@Query('status'), @Query('commodity'))` | Mengambil semua data sampel (mendukung filter query opsional) | `200 OK` |
| `GET` | `/samples/:id` | `findOne(@Param('id'))` | Mengambil detail 1 data sampel berdasarkan `id` | `200 OK` |
| `POST` | `/samples` | `create(@Body() createSampleDto)` | Menambahkan permintaan sampel baru ke array memori | `201 Created` |
| `PATCH` | `/samples/:id` | `update(@Param('id'), @Body() updateSampleDto)` | Memperbarui status, catatan dispatch, atau atribut sampel | `200 OK` |
| `DELETE` | `/samples/:id` | `remove(@Param('id'))` | Menghapus permintaan sampel dari array memori | `200 OK` |
| `POST` | `/samples/reset` | `reset()` | Mengembalikan 4 data seed awal B2B untuk pengujian | `200 OK` |

---

## 4. Validasi DTO & Exception Handling

### Global `ValidationPipe` (`src/main.ts`)
Diaktifkan secara global dengan opsi `whitelist: true`, `forbidNonWhitelisted: true`, dan `transform: true`. Aturan validasi pada `CreateSampleDto` menggunakan `class-validator`:
- `@IsString()`, `@IsNotEmpty()`, `@MinLength(3)` (`buyerName`, `companyName`) dan `@MinLength(10)` (`shippingAddress`)
- `@IsOptional()` + `@IsEmail()` (`email`)
- `@IsIn(...)` (`commodity`, `grade`, `sampleWeight`, `status`)
- `@IsNumber()`, `@Min(100)`, `@Max(10000)` (`weightGrams`)
- `@IsBoolean()` (`requiresCoa`)
- `@IsDateString()` (`requestDate`)

### Built-in NestJS Exceptions (`src/samples/samples.service.ts`)
1. **`NotFoundException` (`404 Not Found`)**: Dilempar pada `findOne`, `update`, dan `remove` apabila `id` sampel (misalnya `SMPL-999`) tidak ditemukan di array memori.
2. **`ConflictException` (`409 Conflict`)**: Dilempar pada `create` dan `update` apabila `trackingAwb` sudah terdaftar pada sampel lain, atau pada `create` apabila sudah ada permintaan aktif berstatus `'Pending Review'` untuk kombinasi `companyName`, `commodity`, dan `grade` yang sama.

---

## 5. Menjalankan & Menguji Backend

```bash
# Install dependensi
npm install

# Jalankan mode development (port 3000)
npm run start:dev

# Build & jalankan unit + e2e test
npm run build
npm test
npm run test:e2e
```

Koleksi pengujian endpoint untuk VS Code REST Client tersedia di [`requests/samples.http`](./requests/samples.http).
