# Monorepo Guide — Step 1: Bootstrap

## โครงสร้าง

```
cashflow-platform/
├── apps/
│   ├── api/          @cashflow/api     — NestJS 10, port 3082
│   └── web/          @cashflow/web     — Next.js 14, port 3081
├── packages/
│   ├── config/       @cashflow/config  — ESLint, Prettier, tsconfig presets
│   ├── database/     @cashflow/database — Prisma client (placeholder)
│   └── shared-types/ @cashflow/shared-types — TypeScript types
├── pnpm-workspace.yaml
├── package.json      — root scripts
└── tsconfig.base.json
```

## วิธีติดตั้ง

```powershell
pnpm install
```

## วิธีรัน Dev Servers

```powershell
# รันทุก app พร้อมกัน
pnpm dev

# รันเฉพาะ API
pnpm --filter @cashflow/api dev   # http://localhost:3082/api/v1

# รันเฉพาะ Web
pnpm --filter @cashflow/web dev   # http://localhost:3081
```

## Endpoints (Step 1)

| Endpoint | Method | Response |
|---|---|---|
| `http://localhost:3082/api/v1` | GET | `{ message, version }` |
| `http://localhost:3082/api/v1/health` | GET | `{ status, timestamp, version, services }` |
| `http://localhost:3081` | GET | Landing page |

## คำสั่งอื่นๆ

```powershell
# Type checking ทุก package
pnpm typecheck

# E2E test สำหรับ API
pnpm test:e2e:api

# Prisma generate (Step 2 เป็นต้นไป)
pnpm db:generate
```

## Package Dependencies

```
@cashflow/web      → @cashflow/shared-types
@cashflow/api      → @cashflow/database, @cashflow/shared-types
@cashflow/database → (standalone)
```

## Port Map

| Service | Port | หมายเหตุ |
|---|---|---|
| Next.js (web) | **3081** | ไม่ชนกับ HRCloud (3000) |
| NestJS (api) | **3082** | ไม่ชนกับ HRCloud |
| PostgreSQL | **5433** | ไม่ชนกับ HRCloud (5432) |
| pgAdmin | **5051** | ไม่ชนกับ HRCloud (5050) |

## เทคโนโลยีที่ใช้ (Pinned Versions)

| Package | Version |
|---|---|
| pnpm | 9.12.0 |
| Next.js | 14.1.4 |
| NestJS | 10.3.3 |
| Prisma | 5.11.0 |
| TypeScript | 5.4.5 |
| Tailwind CSS | 3.4.1 |

## หมายเหตุสำหรับ Step 2

- `@cashflow/database` ยังใช้ stub PrismaClient (`packages/database/dist/index.js`)
- เมื่อ `prisma generate` รันใน Step 2 จะสร้าง real client ใน `packages/database/src/generated/prisma/`
- อัปเดต `packages/database/package.json` main ให้ชี้ไปที่ generated client
