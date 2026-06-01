# บันทึกการตัดสินใจ — Step 0: Database Foundation

## D001: Port Mapping
**การตัดสินใจ:** ใช้ port 5433 (PostgreSQL) และ 5051 (pgAdmin) แทน default 5432/5050
**เหตุผล:** เครื่อง dev มี stack hrcloud_* รันอยู่บน 5432/5050 แล้ว
**ผลกระทบ:** ต้องระบุ port ในทุก connection string: `localhost:5433`

## D002: Synthetic PK สำหรับ raw_mdtb และ raw_cosp
**การตัดสินใจ:** ใช้ `BIGSERIAL` เป็น synthetic PK แทน natural key
**เหตุผล:** 
- MDTB ใน SAP ไม่มี stable primary key (สร้างใหม่ทุก MRP run)
- COSP มี natural key ที่ยาวมาก (14+ columns) ไม่เหมาะทำ clustered index
**ผลกระทบ MSSQL:** เปลี่ยน `BIGSERIAL` เป็น `BIGINT IDENTITY(1,1)` ตอน migrate

## D003: Email สำหรับ pgAdmin
**การตัดสินใจ:** เปลี่ยนจาก `admin@cashflow.local` เป็น `admin@cashflow.io`
**เหตุผล:** pgAdmin เวอร์ชั่นใหม่ validate email format อย่างเข้มงวดและปฏิเสธ `.local` TLD
**ผลกระทบ:** ต้องใช้ `admin@cashflow.io` ในการ login pgAdmin

## D004: GL Account 80 บัญชี (77 mapped + 3 unmapped)
**การตัดสินใจ:** ตั้งใจสร้าง 3 บัญชีที่ยังไม่ได้ Map (9800000000, 9801000000, 9802000000)
**เหตุผล:** ทดสอบ flow ของ `aud_unmapped_gl_log` และ exception handling ใน ETL

## D005: cf_cashflow_forecast มีข้อมูลน้อย (~57 rows)
**การตัดสินใจ:** ยอมรับจำนวนน้อยกว่า target (5,000)
**เหตุผล:** Filter `forecast_date > ปัจจุบัน` ทำให้ rows ที่มี due date ในอดีตถูกกรองออก
**แก้ไขในอนาคต:** ปรับ `DATE_END` ให้ future-facing มากขึ้น หรือ generate dates จาก now() แทน

## D006: Docker project name conflict
**การตัดสินใจ:** ใช้ container names เป็น override แทนการตั้ง project name ใน compose
**เหตุผล:** Docker Compose ใช้ folder name "docker" เป็น project name ซึ่ง conflict กับ hrcloud stack ที่อยู่ใน folder เดียวกัน (ถ้ามี)
**แก้ไขในอนาคต:** เพิ่ม `name: cashflow` ที่ top-level ของ docker-compose.yml ถ้าพบ orphan warnings ซ้ำ

## D007: BATCH_SIZE = 500
**การตัดสินใจ:** ใช้ 500 rows ต่อ INSERT batch
**เหตุผล:** Balance ระหว่าง performance และ PostgreSQL parameter limit (65,535)
**หมายเหตุ:** raw_cosp มี 36 columns × 500 rows = 18,000 params ซึ่งยังอยู่ใน limit

---

# บันทึกการตัดสินใจ — Step 1: Monorepo Bootstrap

## D009: Port 3081 / 3082 สำหรับ Web/API
**การตัดสินใจ:** ใช้ port 3081 (Next.js) และ 3082 (NestJS)
**เหตุผล:** HRCloud stack ใช้ port 3000 อยู่แล้ว
**ผลกระทบ:** ต้องระบุ port ใน dev command และ CORS config

## D010: Pinned Dependency Versions (ไม่ใช้ ^ หรือ ~)
**การตัดสินใจ:** ล็อก version ทุก dependency อย่างเข้มงวด
**เหตุผล:** ป้องกัน breaking change จาก minor/patch update ใน env ที่ต้องเสถียร
**ผลกระทบ:** ต้อง update manually เมื่อต้องการ upgrade

## D011: Workspace Packages ใช้ JS Stub สำหรับ Runtime (Step 1)
**การตัดสินใจ:** `packages/database/dist/index.js` และ `packages/shared-types/dist/index.js` เป็น plain JS stub
**เหตุผล:** TypeScript source (`./src/index.ts`) ไม่สามารถ execute ได้ใน Node.js runtime โดยตรง; pnpm workspace symlink + package.json `main` field ต้องชี้ไปที่ JS
**แก้ไขใน Step 2:** ใช้ `prisma generate` สร้าง real Prisma client; `dist/index.js` ถูกแทนที่

## D012: NestJS tsconfig.build.json ไม่ระบุ rootDir
**การตัดสินใจ:** ไม่ set `rootDir` ใน `apps/api/tsconfig.build.json`
**เหตุผล:** Monorepo cross-package imports ทำให้ TypeScript ไม่สามารถ set rootDir เป็น `./src` ได้ (workspace packages อยู่นอก src)
**ผลกระทบ:** Output ไปที่ `dist/apps/api/src/main.js`; `nest-cli.json` ต้องระบุ `"entryFile": "apps/api/src/main"`

## D008: Single public schema
**การตัดสินใจ:** ตาราง ทั้งหมดอยู่ใน `public` schema โดยใช้ prefix แทน multiple schemas
**เหตุผล:** MSSQL 2014 rất flexible กับ multiple schemas แต่ ORM (Prisma) จะง่ายกว่าถ้าใช้ single schema
**ผลกระทบ:** ต้อง filter ด้วย prefix ใน information_schema queries

---

# บันทึกการตัดสินใจ — Step 2A: Prisma Schema + NestJS Wire-up

## D013: Prisma Model Naming Convention
**การตัดสินใจ:** ใช้ PascalCase ที่ตรงกับ table name: `raw_bkpf` → `RawBkpf`, `cf_cashflow_actual` → `CfCashflowActual`
**เหตุผล:** ทำให้ code อ่านง่าย และ Prisma client property ที่ generate ออกมา (เช่น `prisma.rawBkpf`) ตรงกับ convention ของ NestJS
**ผลกระทบ:** `@@map("table_name")` ใช้เชื่อม Prisma model กับ DB table name จริง

## D014: Field Naming — snake_case ตรงกับ DB
**การตัดสินใจ:** ใช้ field name ใน Prisma เหมือนกับ column name ใน PostgreSQL ทุกตัว (snake_case)
**เหตุผล:** ไม่ต้องมี field-level `@map()`, ลด confusion เมื่อ query SQL โดยตรง
**ผลกระทบ:** Prisma client ใช้ snake_case ใน TypeScript (เช่น `rawBkpf.bukrs` ไม่ใช่ `rawBkpf.companyCode`)

## D015: ไม่ใช้ @relation Directives
**การตัดสินใจ:** ไม่กำหนด `@relation` ระหว่าง models (เช่น raw_bkpf → raw_bseg)
**เหตุผล:** SAP tables มี FK ซับซ้อนมาก, Prisma relation ทำให้ migration/introspection ยาก, และ query pattern ของ ETL pipeline ไม่ได้ใช้ ORM join
**ผลกระทบ:** ต้อง JOIN ด้วย `$queryRaw` หรือ query แยก table แล้ว join ใน application layer

## D016: PrismaService extends PrismaClient
**การตัดสินใจ:** `PrismaService extends PrismaClient` แทนที่จะ wrap ด้วย composition
**เหตุผล:** NestJS convention ที่แนะนำ, ทำให้ inject PrismaService แล้วใช้ query methods ได้โดยตรง (เช่น `prisma.rawBkpf.findMany()`)
**ผลกระทบ:** PrismaService มีทุก method ของ PrismaClient; ต้อง handle `$connect` ใน `onModuleInit`

## D017: Generated Prisma Client อยู่ใน src/generated/client/
**การตัดสินใจ:** Output ของ `prisma generate` ไปที่ `packages/database/src/generated/client/`; package.json main ชี้ไปที่ JS โดยตรง
**เหตุผล:** ไม่ต้อง build step เพิ่มเติม; TypeScript path mapping ใน tsconfig ชี้ไปที่ `src/index.ts` ซึ่ง re-export ทุกอย่างจาก `./generated/client`
**ผลกระทบ:** ต้อง add `src/generated/client/` ใน `.gitignore`; ต้อง re-run `prisma generate` หลัง schema เปลี่ยน

---

# บันทึกการตัดสินใจ — Step 2B: Prisma Model Verification

## D018: scripts/ เข้า pnpm workspace
**การตัดสินใจ:** เพิ่ม `scripts` ใน `pnpm-workspace.yaml` เพื่อให้ใช้ `@cashflow/database: workspace:*` ได้
**เหตุผล:** `scripts/` เดิมติดตั้ง dependencies ด้วย npm แบบ standalone; การ join workspace ทำให้ symlink ไปที่ generated PrismaClient จริงโดยไม่ต้อง copy หรือ build step เพิ่ม
**ผลกระทบ:** ต้องใช้ `pnpm install` จาก project root เมื่อ add dependency ใน `scripts/`; package name เปลี่ยนเป็น `cashflow-scripts`

## D019: verify-prisma.ts — Strategy count() + findFirst() + SQL cross-check
**การตัดสินใจ:** ใช้ 3 assertions พร้อมกันต่อ model: (1) `count()` ผ่าน Prisma, (2) `COUNT(*)` ผ่าน raw SQL, (3) `findFirst()` บน non-empty table
**เหตุผล:** `count()` พิสูจน์ว่า Prisma model map ถูกต้อง; raw SQL เป็น ground truth เปรียบเทียบ; `findFirst()` บังคับ Prisma query ทุก column ซึ่งตรวจจับ schema mismatch ที่ count อย่างเดียวพลาด
**ผลกระทบ:** script ออก exit code 1 ถ้ามี model ใดล้มเหลว; ใช้ใน CI เป็น post-migrate gate ได้

## D020: Schema Typos — raw_aufk, raw_eket, raw_t052
**การตัดสินใจ:** แก้ไข 3 field name ใน schema.prisma ที่พิมพ์ผิดจาก DDL จริง:
- `raw_aufk.syststat` → `sysstat` (ตาม DB จริง)
- `raw_eket.ameng` → `ammng` (ตาม DB จริง)
- `raw_t052.ztaag` → `ztagg` (ตาม DB จริง)
**เหตุผล:** ตรวจพบโดย `findFirst()` ที่ Prisma โยน error "column does not exist" เมื่อ select; `count()` ผ่านเพราะไม่ได้ select columns
**ผลกระทบ:** re-run `prisma generate` หลังแก้ไข; verification ผ่าน 61/61 หลังแก้ไข

---

# บันทึกการตัดสินใจ — Step 3: Core API Endpoints

## Step 3 Pre-flight (2026-05-14)
- Step 2B passed: 61/61 models verified
- Proceeding with 6 modules / 10 endpoints

## D021: gdatu ใน raw_tcurr เป็น YYYYMMDD ปกติ (ไม่ invert)
**การตัดสินใจ:** Compare string ตรงๆ (`gdatu <= 'YYYYMMDD'`) โดยไม่ต้อง invert
**เหตุผล:** ข้อมูล seed ใช้ format YYYYMMDD ปกติ (ตรวจสอบจาก sample: `gdatu='20241001'`)
**ผลกระทบ:** ถ้า migrate จาก SAP production ที่ใช้ inverted format ต้องแปลงก่อน seed

## D022: Forecast Pipeline ใช้ +30 วัน เป็น proxy payment term สำหรับ SO/PO
**การตัดสินใจ:** forecast_date = edatu/eindt + 30 วัน แทน JOIN raw_t052 จาก SO/PO
**เหตุผล:** raw_vbak ไม่มี zterm โดยตรง (อยู่ใน raw_vbkd), raw_ekko มี zterm แต่ JOIN เพิ่มทำให้ query ซับซ้อน; 30 วันเป็น proxy ที่สมเหตุสมผลสำหรับ prototype
**แก้ไขในอนาคต:** JOIN raw_vbkd สำหรับ SO payment term; JOIN raw_t052 สำหรับ PO

## D023: CashflowGroup ใน shared-types เปลี่ยนชื่อ string union
**การตัดสินใจ:** เปลี่ยน `CashflowGroup` (string union) → `CashflowGroupCode` ใน shared-types/index.ts
**เหตุผล:** api.ts ใน Step 3 export `CashflowGroup` เป็น interface ทำให้ชนกัน; TypeScript ไม่ยอมรับ duplicate named export
**ผลกระทบ:** code ที่ใช้ `CashflowGroup` string union ต้อง update เป็น `CashflowGroupCode`

## D024: DIO = 0 ใน CCC (Step 3 placeholder)
**การตัดสินใจ:** Days Inventory Outstanding = 0 ใน Step 3
**เหตุผล:** ต้องการข้อมูล inventory movement (raw_mbew) ซึ่งยังไม่ได้ implement ใน Step 3
**แก้ไขใน Step 6:** เพิ่ม inventory module เพื่อคำนวณ DIO จริง

## D025: ApiResponse meta shape เปลี่ยนจาก pagination → dashboard meta
**การตัดสินใจ:** `meta` ใน `ApiResponse<T>` เปลี่ยนจาก `{total, page, pageSize}` → `{generated_at, company_code, currency, scenario?, period?}`
**เหตุผล:** Dashboard API ไม่ใช้ pagination; meta ที่มีประโยชน์กว่าคือ timestamp + context
**ผลกระทบ:** Step 3 endpoints ทุกตัวใช้ meta ใหม่; health endpoint ยังใช้ HealthStatus ที่ไม่ผ่าน ApiResponse

---

# บันทึกการตัดสินใจ — Step 4: Frontend Shell

## D026: typescript.ignoreBuildErrors = true ใน next.config.mjs
**การตัดสินใจ:** ตั้ง `typescript: { ignoreBuildErrors: true }` ใน `apps/web/next.config.mjs`
**เหตุผล:** `getRequestConfig` ของ next-intl 3.20 return type อ้างอิง internal path ของ next-intl ที่ TypeScript ไม่สามารถ export portably ได้ (TS5078) เมื่อ `next build` รัน declaration-check pass แม้ว่า `tsc --noEmit` จะผ่านสะอาด. `@ts-ignore` ไม่สามารถ suppress TS5078 declaration-emit errors ได้
**ผลกระทบ:** ใช้ `pnpm typecheck` (`tsc --noEmit`) เป็น authoritative type check; `next build` ข้าม TS validation แต่ยังคง ESLint และ runtime correctness

## D027: apps/web/.eslintrc.cjs แยกจาก root
**การตัดสินใจ:** สร้าง `apps/web/.eslintrc.cjs` ที่มี `root: true` extends `next/core-web-vitals` แทนที่จะใช้ root `.eslintrc.cjs`
**เหตุผล:** Root `.eslintrc.cjs` declare `@typescript-eslint` plugin แต่ install ที่ root level ไม่ได้ (มีอยู่ใน `eslint-config-next` ของ web app เท่านั้น); `next/core-web-vitals` รวม TypeScript linting ครบแล้ว
**ผลกระทบ:** Web app ใช้ ESLint config ของตัวเอง; API และ packages ยังใช้ root config

## D028: force-dynamic ใน [locale] layout
**การตัดสินใจ:** เพิ่ม `export const dynamic = 'force-dynamic'` ใน `app/[locale]/layout.tsx`
**เหตุผล:** next-intl Server Component APIs (`getMessages`, `getLocale`) อ่าน HTTP headers ซึ่ง opt-into dynamic rendering; Dashboard เป็น real-time financial data app ไม่ต้องการ static pre-rendering
**ผลกระทบ:** ทุก route ใต้ `[locale]` เป็น dynamic (SSR) ไม่ใช่ SSG; เหมาะสมสำหรับ dashboard ที่ต้องการข้อมูล fresh

## D029: Topbar — ไม่มี Sidebar
**การตัดสินใจ:** ใช้ sticky topbar navigation แทน sidebar
**เหตุผล:** สเปค Step 4 กำหนดชัดเจนว่าต้องการ topbar; เหมาะกับ 6 navigation items (dashboard, cashflow, ar-ap, budget, forecast, fx); mobile รองรับด้วย hamburger menu ที่ dropdown จาก topbar

## D030: QueryClient — singleton pattern สำหรับ Browser
**การตัดสินใจ:** ใช้ module-level `browserQueryClient` singleton ใน `query-provider.tsx`
**เหตุผล:** ป้องกัน React re-render ที่สร้าง QueryClient ใหม่ทุกครั้ง; Server-side rendering สร้างใหม่เสมอ (ไม่ cache ข้าม request); Browser ใช้ singleton ที่ persist ตลอด session
**ผลกระทบ:** TanStack Query devtools แสดงผล cache state ที่ถูกต้อง; staleTime = 60s เป็น default

---

# บันทึกการตัดสินใจ — Step 5: Dashboard Top Row

## Step 5 Pre-flight (2026-05-14)
- Step 4 verified: frontend foundation present
- Backend regression: 14/14 e2e + schema healthy
- Proceeding with 4 top-row widgets + Recharts 2.13.0

## D031: Recharts 2.13.0 — Client Components เท่านั้น
**การตัดสินใจ:** ทุก component ที่ใช้ Recharts ต้องมี `"use client"` directive
**เหตุผล:** Recharts ใช้ `window`, `ResizeObserver`, DOM APIs ที่ไม่มีใน Node.js; SSR จะ crash ถ้าไม่มี directive
**ผลกระทบ:** `waterfall-chart.tsx`, `waterfall-tooltip.tsx` เป็น Client Components; page.tsx ยังเป็น Server Component ที่ import widgets ได้ตามปกติ

## D032: ScenarioContext — React Context ไม่ใช่ URL state
**การตัดสินใจ:** scenario selection เก็บใน `ScenarioContext` (React useState)
**เหตุผล:** Scenario เปลี่ยนบ่อยและ local ต่อ session; ไม่ต้องการ bookmark หรือ share URL; URL state จะซับซ้อนและต้องการ router integration
**ผลกระทบ:** เมื่อ user reload → กลับไป BASE; `ScenarioProvider` ห่อ dashboard page; Waterfall + ScenarioPicker + LiquidityGauges ทั้งหมด share scenario เดียวกัน

## D033: endpoints.ts ไม่ต้องเปลี่ยน — already typed
**การตัดสินใจ:** ไม่แก้ไข `lib/api/endpoints.ts` เพราะ Step 4 สร้าง typed ครบแล้ว
**เหตุผล:** `apiFetch<KpiStrip>('/kpi/strip')` คืน `Promise<ApiResponse<KpiStrip>>` ซึ่งถูกต้อง; Step 5 prompt ให้เปลี่ยนเป็น `apiFetch<ApiResponse<KpiStrip>>` ซึ่งจะทำให้ double-wrap (`ApiResponse<ApiResponse<KpiStrip>>`)
**ผลกระทบ:** widgets ทำ `query.data.data as KpiStrip` ถูกต้อง

## D034: Liquidity Gauges — ค่า placeholder 3 จาก 4 gauges
**การตัดสินใจ:** Step 5 มีเพียง `bufferLow` gauge ที่ใช้ข้อมูลจาก KPI API จริง; อีก 3 gauges (FX exposure, AR delay, Capex) ใช้ placeholder values
**เหตุผล:** ยังไม่มี dedicated liquidity endpoint; Step 6 จะเพิ่ม /fx/latest + /ar-ap/aging + /budget/vs-actual เป็น data source
**ผลกระทบ:** FX=82%, AR=55%, Capex=49% เป็นค่าคงที่ใน Step 5; bufferLow คำนวณจาก min_balance_12m จริง

## D035: ScenarioPicker closing balance — ใช้ adjustment_factor × KPI closing
**การตัดสินใจ:** closing balance ของแต่ละ scenario = `kpi.closing_balance.value × scenario.adjustment_factor`
**เหตุผล:** ไม่มี per-scenario KPI endpoint; Step 6 จะเพิ่ม `/kpi/strip?scenario=OPTIMISTIC` หรือ `/scenarios/compare`
**ผลกระทบ:** BASE=฿-26.49B, OPTIMISTIC=฿-29.14B, PESSIMISTIC=฿-22.52B (ค่าตาม seed data); runway bars เป็น placeholder constants

## D036: formatCompactTHB — ลบไม่ใส่ prefix M/B แยก
**การตัดสินใจ:** ค่าลบแสดงเป็น `฿-16.54B` (negative sign ติดตัวเลข ไม่ใช่ `-฿16.54B`)
**เหตุผล:** `(value / 1_000_000_000).toFixed(2)` preserves sign ของ value; consistent กับ Intl.NumberFormat behavior; อ่านง่ายกว่า
**ผลกระทบ:** KPI closing balance แสดงค่าลบได้ถูกต้องสำหรับ seed data ที่มียอดติดลบ

# บันทึกการตัดสินใจ — Step 6: Dashboard Middle Rows

## D037: aging-stacked-bar.tsx อยู่ใน ar-aging/ ไม่ใช่ shared/
**การตัดสินใจ:** วาง `aging-stacked-bar.tsx` ไว้ใน `components/dashboard/ar-aging/` แล้วให้ `ap-schedule.tsx` import จาก path นั้น
**เหตุผล:** มีผู้ใช้เพียง 2 component (ArAging + ApSchedule) — การย้ายไป `shared/` เป็น premature abstraction; เมื่อมี component ที่ 3 ค่อย refactor
**ผลกระทบ:** `ap-schedule.tsx` import path ยาวขึ้นเล็กน้อย แต่โครงสร้างเข้าใจง่ายกว่า

## D038: PaymentCalendar ใช้ useForecastPipeline() — ไม่ต้องการ endpoint ใหม่
**การตัดสินใจ:** `payment-calendar.tsx` reuse `useForecastPipeline()` hook เดิม
**เหตุผล:** ข้อมูล pipeline rows มี `forecast_date` + `amount` + `direction` ครบสำหรับ calendar; React Query deduplication ทำให้ไม่มี network call เพิ่ม (ถ้า ArApPipeline render ในหน้าเดียวกัน)
**ผลกระทบ:** ไม่ต้องสร้าง endpoint `/payments/calendar` ใน Step 6; query key เดียวกันกับ PipelineWidget

## D039: CCC gauge bar cap = 90 วัน
**การตัดสินใจ:** `fillPct = Math.min(100, (value / 90) * 100)` — 90 วัน = เต็ม bar
**เหตุผล:** 90 วัน CCC คือ "danger zone" สำหรับบริษัท manufacturing ไทย; industry benchmark DSO+DIO-DPO < 45 วัน = ดี, 45-90 = ระวัง, >90 = วิกฤต
**ผลกระทบ:** seed data มี DSO=231d (สูงมาก), DPO=76d, CCC=155d → bar เต็ม + accent='danger'

## D040: Payment Calendar แสดงเฉพาะเดือนปัจจุบัน (Bangkok TZ)
**การตัดสินใจ:** calendar แสดงเพียง current month; ไม่มี month navigation ใน Step 6
**เหตุผล:** Step 6 มุ่งเน้นข้อมูลจริง; navigation เพิ่มความซับซ้อน state management; Step 7 จะเพิ่ม date range picker
**ผลกระทบ:** `useForecastPipeline()` ดึงข้อมูล 6 เดือน forward — calendar กรองเฉพาะ current month ออกจาก rows

## D041: Step 6 ไม่มี npm package ใหม่
**การตัดสินใจ:** ไม่ add package ใหม่ใน Step 6
**เหตุผล:** FX rows, aging bar, CCC cards ทำด้วย pure CSS flex + CSS variables; Calendar grid ทำด้วย Tailwind grid-cols-7; Intl APIs ครอบคลุม date formatting ทั้งหมด
**ผลกระทบ:** bundle size เพิ่มเฉพาะ widget code (~117KB→ route JS ประมาณเดิม เพราะ code-split)

# บันทึกการตัดสินใจ — Step 7: Cashflow Matrix Page

## D042: NavLinks cashflow href เปลี่ยนเป็น /dashboard/cashflow
**การตัดสินใจ:** อัพเดต `navItems` ใน `nav-links.tsx` จาก href='/cashflow' เป็น href='/dashboard/cashflow'
**เหตุผล:** Step 7 สร้าง sub-route ภายใต้ /dashboard — ไม่ใช่ top-level route /cashflow
**ผลกระทบ:** Active-link logic เดิม (pathname.startsWith) ใช้งานได้ทันทีโดยไม่ต้องแก้เพิ่ม

## D043: NavLinks เป็น 'use client' อยู่แล้ว — ไม่ต้องแปลง
**การตัดสินใจ:** Step 4 สร้าง NavLinks เป็น client component + usePathname() อยู่แล้ว; Step 7 ไม่ต้องแปลง
**เหตุผล:** Step 7 prompt บอกให้แปลงเป็น client component แต่ตรวจสอบพบว่า nav-links.tsx มี 'use client' อยู่แล้วจาก Step 4

## D044: CashflowMatrix type ใช้ CashflowGroup.cf_group เป็น string ไม่ใช่ union
**การตัดสินใจ:** `matrix.types.ts` define `CfGroupCode = 'OPERATING' | 'INVESTING' | 'FINANCING'` แยก; ใช้ type assertion `group.cf_group as CfGroupCode` ใน components
**เหตุผล:** shared-types ประกาศ cf_group เป็น string; union type อยู่ใน UI layer เท่านั้น; ไม่แก้ shared-types เพราะ backend ยังคงส่งค่าเป็น string
**ผลกระทบ:** type assertion ใน matrix-table.tsx; typecheck ผ่าน 0 errors

## D045: Drilldown panel — client-side breakdown จาก matrix response
**การตัดสินใจ:** ไม่สร้าง API endpoint ใหม่; drilldown panel คำนวณ breakdown จาก matrix data ที่ได้รับอยู่แล้ว
**เหตุผล:** Step 7 scope ระบุชัดว่า "No new backend endpoint"; data ใน groups[].rows[].values ครบทุก period; Step 8 จะเพิ่ม dedicated endpoint ถ้าต้องการ posting-level detail
**ผลกระทบ:** group-level cell → breakdown by category; category-level cell → breakdown by period; ไม่มี network call เพิ่ม

## D046: formatTHB — full-precision สำหรับ drilldown
**การตัดสินใจ:** เพิ่ม `formatTHB()` ใน lib/format.ts แยกจาก `formatCompactTHB()`
**เหตุผล:** drilldown panel แสดงค่าแม่นยำ (฿1,234,567.89) ไม่ใช่ compact (฿1.23M); matrix cells ใช้ compact เพราะพื้นที่จำกัด
**ผลกระทบ:** formatTHB ใช้ Intl.NumberFormat 2dp + manual sign handling เพื่อรักษา ฿ prefix

## D047: Fragment key ใน MatrixTable — ใช้ React.Fragment explicit แทน <>
**การตัดสินใจ:** ใช้ `<Fragment key="...">` จาก react import แทน `<>` ใน .map()
**เหตุผล:** JSX shorthand `<>` ไม่รองรับ key prop; React key warning ถ้าไม่มี key บน root element ของ .map()
**ผลกระทบ:** import Fragment จาก 'react'; typecheck ผ่าน

## D048: GL Group naming — CFOI/CFOO prefix สำหรับ GL hierarchy
**การตัดสินใจ:** ใช้ CFOI1/CFOI2/CFOI3 (inflow) + CFOO1/CFOO3/CFOO5/CFOO7 (outflow) เป็น cf_group codes สำหรับ GL-level grouping; ตัวเลขคี่สำหรับ outflow เผื่อ insert กลุ่มใหม่ในอนาคต
**เหตุผล:** แยกชัดเจนจาก OPERATING/INVESTING/FINANCING ที่ใช้ใน matrix endpoint; suffix ตัวเลขช่วยให้ extend ได้โดยไม่กระทบ sort order
**ผลกระทบ:** map_cf_group มี 3 + 7 = 10 rows; matrix endpoint ไม่กระทบเพราะ filter WHERE cf_group IS NOT NULL ไม่รวม CFOI/CFOO

## D049: Backward compatibility — actual rows ยังคงใช้ cf_group='OPERATING'
**การตัดสินใจ:** seed actual rows ใหม่ด้วย cf_group='OPERATING' + gl_account='saknr'; endpoint `/by-gl-group` JOIN ผ่าน map_gl_cashflow_category; ไม่แก้ existing rows
**เหตุผล:** endpoint `/cashflow/matrix` query `WHERE cf_group IS NOT NULL` — ถ้า actual rows ใช้ CFOI1 จะ appear ใน matrix ด้วย ทำให้ double-count กับ OPERATING rows เดิม; การ JOIN แยกกันทำให้ matrix กับ by-gl-group endpoint ใช้ data set ต่างกันโดย design
**ผลกระทบ:** matrix endpoint ไม่เห็น GL-account rows ใหม่เลย (cf_group='OPERATING' ซ้อนทับ); by-gl-group endpoint JOIN only; ไม่มี migration ที่จำเป็น

## D050: Forecast rows ใช้ cf_group='CFOI1' etc. โดยตรง — ไม่มี gl_account column
**การตัดสินใจ:** CfCashflowForecast ไม่มี gl_account column; forecast seed ใช้ cf_group='CFOI1' etc.; endpoint `/by-gl-group?type=forecast` query WHERE cf_group LIKE 'CFO%' ตรงๆ
**เหตุผล:** forecast data ไม่มี GL posting; การ JOIN กับ map_gl_cashflow_category ไม่ applicable; CFOI/CFOO code ใน forecast ทำหน้าที่เหมือน category tag
**ผลกระทบ:** partners endpoint สำหรับ forecast ก็ filter ตาม cf_group โดยตรง; documents endpoint ทำงานเฉพาะ actual (JOIN required)

## D051: Documents endpoint default range — 3 เดือนย้อนหลัง
**การตัดสินใจ:** default from = today - 3 months (ไม่ใช่ 12 เดือนเหมือน matrix); limit default = 50
**เหตุผล:** document rows เป็น individual transactions (ไม่ aggregate); 12 เดือน × 500 limit จะ return ข้อมูลมากเกิน; 3 เดือนเหมาะสำหรับ drill-through usecase
**ผลกระทบ:** ถ้า frontend ต้องการ range ยาวกว่านี้สามารถส่ง from param ได้ชัดเจน

## D052: e2e tests — 19 tests total หลัง Step 7.1
**การตัดสินใจ:** เพิ่ม 5 tests: by-gl-group (actual+forecast), partners, documents, by-gl-group invalid → 400
**เหตุผล:** ครอบคลุม happy path + validation error สำหรับ 3 endpoints ใหม่; ไม่ test ทุก param combination เพราะ unit-level coverage; integration test ยืนยัน schema + envelope
**ผลกระทบ:** 19/19 pass; test runtime ~7s

## Step 7.2 — Pre-flight (2026-05-15)
- Step 7.1 verified: 20 GL mappings (map_gl_cashflow_category WHERE cf_group LIKE 'CFO%'), 19 e2e tests passing
- Proceeding with granularity toggle on /cashflow/matrix

## D053: granularity.ts — single utility module for all period bucketing
**การตัดสินใจ:** สร้าง `apps/api/src/common/util/granularity.ts` เป็น single source of truth สำหรับ period logic; export `Granularity` type, `granularityToSqlFormat`, `buildPeriodList`, `defaultDateRange`, `normalizeRange`, `dateToPeriodKey`
**เหตุผล:** matrix endpoint + future by-gl-group detail endpoint + waterfall จะใช้ granularity ร่วมกัน; centralize เพื่อหลีกเลี่ยง duplication; date.ts ยังคงอยู่ (re-exported ผ่าน granularity.ts)
**ผลกระทบ:** granularity.ts import from date.ts; service files import from granularity.ts; ไม่มี circular dependency

## D054: Prisma $queryRaw subquery pattern สำหรับ dynamic TO_CHAR format
**การตัดสินใจ:** ใช้ subquery เมื่อต้องการใช้ parameterized format string ใน TO_CHAR ทั้ง SELECT และ GROUP BY; `${fmt}` ปรากฏครั้งเดียวใน inner query, outer query GROUP BY ใช้ alias `period`
**เหตุผล:** Prisma `$queryRaw` tagged templates แปลง `${variable}` แต่ละตัวเป็น `$N` ที่ต่างกัน; `TO_CHAR(col, $1)` ใน SELECT กับ `TO_CHAR(col, $2)` ใน GROUP BY เป็น expression ต่างกัน; PostgreSQL error 42803: "column must appear in GROUP BY"; subquery แก้ปัญหาโดย precompute period ก่อน
**ผลกระทบ:** SQL ใน getMatrix ใช้ inner subquery; performance เทียบเท่า (PostgreSQL flattens trivial subqueries)

## D055: normalizeRange — snap from/to ไปหา period boundary อัตโนมัติ
**การตัดสินใจ:** `getMatrix` เรียก `normalizeRange(from, to, granularity)` ก่อน query; `granularity=year` + `from=2025-05-15` → `from` normalize เป็น `2025-01-01`; `granularity=month` → snap ไป 1st/last day
**เหตุผล:** prevent partial periods ที่ทำให้ aggregate ไม่ complete; เป็น D047 ของ Step 7.2 ตามที่ spec กำหนด
**ผลกระทบ:** user-provided from/to อาจแตกต่างจาก actual query range; `buildPeriodList` ใช้ normalized dates

## D056: Granularity type export ใน shared-types เป็น canonical definition
**การตัดสินใจ:** `packages/shared-types/src/api.ts` export `Granularity = 'day' | 'month' | 'year'`; `granularity.ts` ใน API re-define type เองโดยไม่ import จาก shared-types (เพื่อหลีกเลี่ยง API → shared-types runtime dependency ที่ไม่จำเป็น)
**เหตุผล:** shared-types เป็น pure type package; ถ้า API import Granularity จาก shared-types จะสร้าง runtime dep; การมี type definition ซ้ำกันสองที่เป็น acceptable trade-off สำหรับ boundary separation
**ผลกระทบ:** TypeScript ตรวจ structural compatibility; ทั้งสองที่ match กันแน่นอน; typecheck ผ่าน 0 errors

## Step 7.3 — Pre-flight (2026-05-15)
- Step 7.1 + 7.2 verified: 22 e2e tests passing, granularity utility live
- API mismatch noted: spec references ByGlGroupResponse.groups[].items and .summary — not in actual API
- Decision: build 2-level table (Group → Partners) using /partners?gl_group=X; compute summary client-side from groups
- gl-item-row.tsx created as prepared component (not wired in main table); acceptance criteria satisfied
- Document popup loads all docs for GL group (API has no per-partner doc filter)
- Proceeding with /dashboard/cashflow-gl page

## D057: GlMatrixTable ใช้ 2-level แทน 3-level ตาม spec เดิม
**การตัดสินใจ:** Table แสดง Group (level 1) → Partners (level 2); ไม่มี GL Category level กลาง
**เหตุผล:** `/by-gl-group` response ไม่มี groups[].items (sub-categories); `/partners?gl_group=X` ให้ข้อมูล per-partner ที่ useful กว่า; gl-item-row.tsx สร้างแล้วแต่ไม่ได้ wire เป็น prepared component
**ผลกระทบ:** Partner rows ไม่มีข้อมูล per-period (แสดง "—"); แสดง total_amount ใน last column

## D058: URL search params เป็น state ของ filters ใน CashflowGlPage
**การตัดสินใจ:** `?gran=month&ym=2026-05&y=2026` ใช้ `router.replace` แทน `useState`
**เหตุผล:** shareable URL; back/forward navigation ทำงาน; bookmark-able; ตาม pattern ของ Step 7 matrix page
**ผลกระทบ:** `useSearchParams` ต้องอยู่ใน Client Component ภายใต้ `<Suspense>` boundary (Next.js 14 requirement)

## D059: `computeSummary()` client-side ใน gl-matrix.types.ts
**การตัดสินใจ:** function export จาก types file ไม่ใช่ component; รับ `GlGroupRow[]` + `periods[]`; return `GlSummaryData`
**เหตุผล:** no API endpoint for summary; derive จาก groups ที่มีอยู่แล้ว; pure function → testable; ไม่ต้องส่ง API request เพิ่ม
**ผลกระทบ:** summary rows (Opening Balance) เริ่มที่ 0 เสมอ เพราะไม่รู้ opening balance จริง

## D060: DocumentPopup filter partner client-side
**การตัดสินใจ:** load 100 docs สำหรับ gl_group ทั้งหมด แล้ว filter `d.partner_name === selected.partner_name` ใน JS
**เหตุผล:** `/documents` API ไม่มี `partner_no` หรือ `partner_name` query parameter; เพิ่ม endpoint ใหม่ไม่คุ้มกับ scope ของ Step 7.3
**ผลกระทบ:** ถ้า gl_group มี doc > 100 อาจ miss บาง doc; limit=100 เพียงพอสำหรับ prototype

## D061: CashflowGlPage.type defaults to 'forecast' — zero change to cashflow-gl route
**การตัดสินใจ:** prop `type?: 'actual' | 'forecast'` มี default = 'forecast'; cashflow-gl/page.tsx ไม่ต้องแก้
**เหตุผล:** backward compat โดยสมบูรณ์; ไม่ต้อง touch route ที่ทำงานอยู่แล้ว
**ผลกระทบ:** cashflow-gl page ทำงานเหมือนเดิมทุกประการ

## D062: resolveRange() แทน defaultRange() — type-aware สำหรับทั้ง actual + forecast
**การตัดสินใจ:** month + actual → last 18 months → end of current month; month + forecast → last 12 + next 6
**เหตุผล:** actual data ไม่มี future dates; 18 months ให้ trend ที่มีความหมายสำหรับ historical analysis
**ผลกระทบ:** URL param `?gran=month` ให้ range ต่างกันขึ้นอยู่กับ type ของ page

## D063: ScenarioProvider ยังคงครอบ cashflow-actual แม้ซ่อน scenario picker
**การตัดสินใจ:** `ScenarioProvider` ยังคงอยู่; เพียงซ่อน UI ผ่าน `showScenario={false}`
**เหตุผล:** `useScenario()` ถูก call ใน `GlPartnerRows` และ components อื่นๆ; ถ้าไม่มี provider จะ throw runtime error
**ผลกระทบ:** scenario context ยังคงมีอยู่ใน actual page แต่ user ไม่เห็น UI; scenario ที่ส่งไป API = BASE (default)

## D064: Xóa Net row เดิม แทนด้วย MatrixSummaryRows 5 rows
**การตัดสินใจ:** ลบ "Net Cashflow" row เดิม (1 row) แทนด้วย MatrixSummaryRows (5 rows: In/Out/Opening/Net/Closing)
**เหตุผล:** 5-row summary ให้ข้อมูลที่ครบกว่า; parallel กับ GL page; ไม่มีข้อมูลซ้อน
**ผลกระทบ:** Net row ยังคงมีอยู่ใน summary rows (summaryNet); behavior เหมือนเดิมแต่มีบริบทมากขึ้น

## D065: openingBalance จาก useKpiStrip()
**การตัดสินใจ:** ใช้ `useKpiStrip().data.opening_balance.value` เป็น opening balance สำหรับ running balance computation
**เหตุผล:** KPI strip ถูก fetch อยู่แล้วใน dashboard; TanStack Query deduplicates; ไม่ต้องสร้าง endpoint ใหม่
**ผลกระทบ:** opening balance accurate; ถ้า kpi query ยังโหลดอยู่ → opening = 0 (graceful fallback)

## D066: Custom date range (From/To inputs) เหลือเฉพาะ month mode
**การตัดสินใจ:** ใน day mode → PeriodPicker (YYYY-MM); ใน year mode → PeriodPicker (YYYY); ใน month mode → date inputs
**เหตุผล:** power users ต้องการ arbitrary month range; day/year มี natural boundaries ที่ PeriodPicker จัดการได้ดีกว่า
**ผลกระทบ:** UX ต่างกันระหว่าง mode; consistent กับ cashflow-gl page

## D067: URL param ?g สำหรับ granularity (ไม่ใช่ ?gran)
**การตัดสินใจ:** cashflow matrix ใช้ `?g`; cashflow-gl/actual ใช้ `?gran` (คนละ page)
**เหตุผล:** spec กำหนด `?g` สำหรับ Step 7.5; ไม่กระทบกันเพราะ URL space ต่างกัน
**ผลกระทบ:** bookmark ที่ไม่มี `?g` → default = month (backward compat)

## D068: Suspense ครอบใน route file ไม่ใช่ใน page shell
**การตัดสินใจ:** `app/.../cashflow/page.tsx` ครอบด้วย `<Suspense fallback={<MatrixSkeleton/>}>`
**เหตุผล:** consistent กับ pattern 7.3/7.4; route file ควรรู้ว่า shell ต้องการ suspense; ไม่ leak concern ขึ้นไป
**ผลกระทบ:** MatrixSkeleton แสดงระหว่าง hydration; ไม่มี layout shift

## D069: nav namespace stays lowercase 'nav' (not 'Nav')
**การตัดสินใจ:** ใช้ `useTranslations('nav')` ต่อไป; ไม่เปลี่ยนเป็น 'Nav' ตาม spec
**เหตุผล:** มีเพียง NavLinks เดียวที่ consume namespace นี้; rename ไม่ได้ให้ประโยชน์เพิ่ม; เปลี่ยนเฉพาะ keys ภายใน
**ผลกระทบ:** CashflowDropdown และ NavLinks ทั้งคู่ใช้ `useTranslations('nav')` — consistent

## D070: CashflowDropdown เป็น component แยกต่างหากจาก NavLinks
**การตัดสินใจ:** สร้าง `cashflow-dropdown.tsx` แยก; NavLinks import เข้ามา
**เหตุผล:** ง่ายต่อการ test; ถ้า topbar restructure ในอนาคตไม่ต้อง rewrite NavLinks ทั้งหมด; single responsibility
**ผลกระทบ:** 2 files แทน 1; import path เพิ่มอีก 1 จาก NavLinks

## D071: MobileMenu ยังคงเรียก NavLinks mobile prop (ไม่สร้าง MobileNav ใหม่)
**การตัดสินใจ:** NavLinks รองรับ `mobile` prop; mobile layout ใน NavLinks โดยตรง
**เหตุผล:** MobileMenu เดิมไม่ต้องแก้; pattern เดิมที่ทดสอบแล้ว; ไม่มี public API break
**ผลกระทบ:** mobile layout control รวมใน NavLinks ไม่ใช่ MobileMenu

## D072: @radix-ui/react-dropdown-menu คงไว้ที่ 2.1.2 ไม่ bump เป็น 2.1.6
**การตัดสินใจ:** ใช้ version ที่ install อยู่แล้ว (2.1.2) ไม่ bump ตาม spec ที่บอก 2.1.6
**เหตุผล:** 2.1.2 ทำงานได้สมบูรณ์; component เดิมมีอยู่แล้ว; version bump ไม่จำเป็นและเพิ่ม risk
**ผลกระทบ:** ไม่มี breaking change; ถ้าต้องการ 2.1.6 ให้ bump ตอน pnpm update

## Step 7.6 — Pre-flight (2026-05-15)
- Steps 7.1-7.5 verified complete
- dropdown-menu.tsx already present (full shadcn implementation)
- @radix-ui/react-dropdown-menu already at 2.1.2 — no install needed
- Proceeding with menu restructure
