# Ryco Spices - Unified Fullstack Platform

## 1. Project Overview & Architecture
Ryco Spices is a fullstack digital trade platform for an Indonesian spice exporter, connecting agroforestry smallholders across the Spice Islands (Banda Neira, Ambon, and Sulawesi) with international wholesale spice importers, extractors, and food processors.

This repository (`Project-PPW-Tugas9-NestJS`) continues from the `Project-PPW` fullstack platform and integrates two React frontend applications with a NestJS MVC REST backend:

1. **`ryco-backend` (Backend REST API — NestJS v12 MVC)**:
   A NestJS MVC backend managing the primary **`samples`** (`Sample`) domain resource with in-memory CRUD storage, `class-validator` DTO validation + global `ValidationPipe`, CORS support, and built-in NestJS exception handling (`NotFoundException`, `ConflictException`).
2. **`ryco-sample-portal` (Application 2 — Internal B2B Sample Tracking Portal)**:
   Connected directly to `ryco-backend` (`http://localhost:3000/samples`) via `fetch` (`src/services/sampleApi.js`), enabling real-time creation (`POST`), monitoring/filtering (`GET`), dossier status updates (`PATCH`), and deletion (`DELETE`) of international spice sample dispatches.
3. **`ryco-spices-react` (Application 1 — Public B2B Export Website)**:
   A 5-route React Router DOM v6 corporate website presenting product specifications, volcanic origin stories, harvest news bulletins, and B2B inquiry flows.

---

## 2. Directory Layout

```text
Project-PPW-Tugas9-NestJS/
├── README.md                              # Master project documentation & verification screenshots
├── .gitignore                             # Ignore node_modules, build dist, and cache
├── docs/
│   └── screenshots/                       # Bab 9 REST Client & Fullstack E2E verification screenshots
│
├── ryco-backend/                          # Backend NestJS MVC REST API (Port 3000)
│   ├── requests/
│   │   └── samples.http                   # VS Code REST Client request collection (CRUD + errors)
│   ├── src/
│   │   ├── main.ts                        # Global ValidationPipe + CORS bootstrap
│   │   ├── app.module.ts                  # Root module importing SamplesModule
│   │   └── samples/
│   │       ├── constants/                 # Commodity, grade, sample weight & status constants
│   │       ├── dto/                       # CreateSampleDto & UpdateSampleDto (class-validator)
│   │       ├── entities/                  # Sample entity model
│   │       ├── samples.controller.ts      # REST endpoints with Dependency Injection
│   │       ├── samples.service.ts         # In-memory CRUD service + NestJS exceptions
│   │       └── samples.module.ts
│   ├── test/                              # E2E tests (app.e2e-spec.ts & samples.e2e-spec.ts)
│   ├── README.md                          # Backend technical documentation
│   └── package.json
│
├── ryco-sample-portal/                    # Internal B2B Sample Tracking Portal (Port 5174)
│   ├── src/
│   │   ├── services/sampleApi.js          # Fetch client for NestJS /samples REST API
│   │   ├── components/                    # Header, StatsSummary, SampleForm, SampleList, SampleCard, SampleDetailModal, EmptyState
│   │   ├── constants/                     # Spices taxonomy, dependent grades, global countries
│   │   ├── App.jsx                        # Stateful API-connected CRUD dashboard
│   │   └── main.jsx
│   ├── screenshots/                       # Bab 6 verification screenshots
│   └── package.json
│
└── ryco-spices-react/                     # Public B2B Export Website (Port 5173)
    ├── src/
    │   ├── pages/                         # 5 Routes: Home, About, Products, News, Contact
    │   ├── components/                    # Navbar, Footer, ArticleModal, ToastNotification, ScrollToTop
    │   ├── data/                          # Product specifications catalog & harvest news articles
    │   └── App.jsx
    ├── screenshots/                       # Bab 6 verification screenshots
    └── package.json
```

---

## 3. Backend API Specification (Bab 9 — NestJS Dasar + Struktur MVC)

### Primary Data Resource: `samples` (`Sample` Entity)
`ryco-backend/src/samples/entities/sample.entity.ts` models international B2B sample dispatch requests with varied field types (`string`, `number`, `boolean`, `Date`, `SampleStatus`):
- **Core Identifiers & Buyer**: `id` (`string`), `buyerName` (`string`), `companyName` (`string`), `email` (`string`), `phone` (`string`)
- **Destination & Courier**: `country` (`string`), `city` (`string`), `postalCode` (`string`), `shippingAddress` (`string`), `courierService` (`string`), `trackingAwb` (`string`)
- **Commodity & Lab Specs**: `commodity` (`string`), `grade` (`string`), `sampleWeight` (`string`), `weightGrams` (`number`), `requiresCoa` (`boolean`), `packagingType` (`string`)
- **Lifecycle & Timestamps**: `dispatchNotes` (`string`), `requestDate` (`string` ISO date), `status` (`'Pending Review' | 'Shipped / Dispatched' | 'Delivered'`), `createdAt` (`Date`), `updatedAt` (`Date`)

### REST Endpoints (`SamplesController` with Dependency Injection)
| HTTP Method | Route | Service Method | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/samples` | `samplesService.findAll(status, commodity)` | `200 OK` — Array of `Sample` |
| `GET` | `/samples/:id` | `samplesService.findOne(id)` | `200 OK` — Single `Sample` |
| `POST` | `/samples` | `samplesService.create(createSampleDto)` | `201 Created` — Created `Sample` |
| `PATCH` | `/samples/:id` | `samplesService.update(id, updateSampleDto)` | `200 OK` — Updated `Sample` |
| `DELETE` | `/samples/:id` | `samplesService.remove(id)` | `200 OK` — Deletion confirmation |
| `POST` | `/samples/reset` | `samplesService.reset()` | `200 OK` — Restores 4 seed records |

### DTO Validation & Exception Handling
- **Global `ValidationPipe`** (`ryco-backend/src/main.ts`): Configured with `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`.
- **`CreateSampleDto` & `UpdateSampleDto`**: Enforces `@IsString`, `@IsNotEmpty`, `@MinLength`, `@IsOptional`, `@IsEmail`, `@IsIn`, `@IsNumber`, `@Min`, `@Max`, `@IsBoolean`, and `@IsDateString`; `UpdateSampleDto` extends `PartialType(CreateSampleDto)`.
- **NestJS Exceptions**:
  1. `NotFoundException` (`404 Not Found`) when requesting, updating, or deleting a non-existent ID (e.g., `SMPL-999`).
  2. `ConflictException` (`409 Conflict`) when submitting a duplicate `trackingAwb` or a duplicate active `Pending Review` request for the same company, commodity, and grade.

---

## 4. Prerequisites & Simultaneous Execution

### Prerequisites
- Node.js version 18.0.0 or higher (tested on v26.8.1)
- npm version 9.0.0 or higher
- Git version 2.30 or higher

### Step 1: Install Dependencies
```bash
cd ryco-backend && npm install && cd ..
cd ryco-sample-portal && npm install && cd ..
cd ryco-spices-react && npm install && cd ..
```

### Step 2: Run the Backend & Frontends Simultaneously

**Terminal 1 (NestJS MVC Backend API on Port 3000)**:
```bash
cd ryco-backend
npm run start:dev
```
API Base URL: **`http://localhost:3000/samples`**

**Terminal 2 (Internal Sample Portal on Port 5174 — connected to NestJS API)**:
```bash
cd ryco-sample-portal
npm run dev -- --port 5174
```
Accessible at: **`http://localhost:5174/`**

**Terminal 3 (Optional — Public B2B Application on Port 5173)**:
```bash
cd ryco-spices-react
npm run dev -- --port 5173
```
Accessible at: **`http://localhost:5173/`**

### Step 3: Run Backend Tests
```bash
cd ryco-backend
npm run build
npm test
npm run test:e2e
```

---

## 5. Verification Screenshots (Bab 9 — NestJS Dasar + MVC & Fullstack Integration)

### Stage 1: REST Client Testing per HTTP Method (`ryco-backend/requests/samples.http`)

#### 1. `GET /samples` — Retrieve All Sample Requests (`200 OK`)
![GET All Samples](docs/screenshots/01_rest_get_all.png)

#### 2. `GET /samples/SMPL-101` — Retrieve Single Sample by ID (`200 OK`)
![GET Single Sample](docs/screenshots/02_rest_get_one.png)

#### 3. `POST /samples` — Create New Sample with Validated DTO (`201 Created`)
![POST Create Sample](docs/screenshots/03_rest_post_create.png)

#### 4. `PATCH /samples/SMPL-105` — Update Status & Dispatch Notes (`200 OK`)
![PATCH Update Sample](docs/screenshots/04_rest_patch_update.png)

#### 5. `DELETE /samples/SMPL-105` — Delete Sample Record (`200 OK`)
![DELETE Sample](docs/screenshots/05_rest_delete.png)

### Stage 2: DTO Validation & NestJS Exception Handling

#### 6. Global `ValidationPipe` Rejection (`400 Bad Request`)
![Validation Error 400](docs/screenshots/06_rest_error_validation_400.png)

#### 7. `NotFoundException` for Unknown ID (`404 Not Found`)
![NotFound Exception 404](docs/screenshots/07_rest_error_not_found_404.png)

#### 8. `ConflictException` for Duplicate AWB (`409 Conflict`)
![Conflict Exception 409](docs/screenshots/08_rest_error_conflict_409.png)

### Stage 3: Fullstack Integration (`ryco-sample-portal` ↔ `ryco-backend`)

#### 9. Initial Dashboard Load from NestJS `GET /samples`
![Frontend Load from API](docs/screenshots/09_frontend_dashboard_api_load.png)

#### 10. Create New Sample via Form (`POST /samples`)
![Frontend Create Sample](docs/screenshots/10_frontend_create_sample.png)

#### 11. Update Status via Dossier Modal & Persist Across Reload (`PATCH /samples/:id`)
![Frontend Update Sample](docs/screenshots/11_frontend_update_sample.png)

#### 12. Delete Sample from Monitoring Dashboard (`DELETE /samples/:id`)
![Frontend Delete Sample](docs/screenshots/12_frontend_delete_sample.png)

---

## 6. Previous Bab 6 Verification Screenshots
- `ryco-spices-react/screenshots/`: Public B2B website views (`01_home_desktop.png` – `05_contact_sample_form.png`)
- `ryco-sample-portal/screenshots/`: Standalone React portal views (`01_initial_vite_running.png` – `04_empty_state_conditional_rendering.png`)

---

## 7. Quality Standards & Regulatory Compliance
- **Indonesia Agricultural Quarantine Agency**: Phytosanitary Certification for all agricultural exports.
- **Ministry of Trade Republic of Indonesia**: Certificate of Origin (COO Form A, Form D, and General COO).
- **European Commission Regulation (EU) 2023/915**: Maximum allowable residue limits for Aflatoxin B1 (< 5 ppb) and total Aflatoxins (< 10 ppb).
- **United States FDA & ASTA Guidelines**: Cleanliness specifications for imported whole tree spices.
- **International Maritime Organization (IMO)**: Standardized maritime fumigation and container moisture condensation protocols.
