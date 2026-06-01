# Cashflow Platform — Database Foundation (Step 0)

## ข้อกำหนดเบื้องต้น
- Docker Desktop (พร้อม WSL2 บน Windows)
- Node.js 20+

## Port ที่ใช้

| Service | Host Port | Container Port |
|---|---|---|
| PostgreSQL | **5433** | 5432 |
| pgAdmin | **5051** | 80 |

> ใช้ 5433/5051 เพราะ hrcloud_* รันบน 5432/5050 อยู่แล้ว  
> ถ้าต้องการเปลี่ยน port แก้ใน `docker/.env`

## วิธีติดตั้ง (3 คำสั่ง)

```powershell
# 1. Start database
cd docker; Copy-Item .env.example .env; docker compose up -d

# 2. Apply DDL schema
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/01_ddl_raw.sql
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/02_ddl_map.sql
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/03_ddl_cf.sql
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/04_ddl_aud.sql
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/05_ddl_rpt.sql
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/06_indexes.sql

# 3. Seed data (~2-3 minutes)
cd ..\scripts; npm install; npm run seed
```

## เชื่อมต่อ pgAdmin

- **URL:** http://localhost:5051
- **Email:** admin@cashflow.io
- **Password:** admin
- Server "cashflow-postgres" ลงทะเบียนอัตโนมัติ — password = `changeme_local_only`

## Connection String (สำหรับ NestJS/Prisma ใน Step 1)

```
postgresql://cashflow_admin:changeme_local_only@localhost:5433/cashflowdev
```

## ตรวจสอบ

```powershell
# ตรวจสอบ container สถานะ
docker ps --filter "name=cashflow"

# ตรวจสอบจำนวนตาราง (ควรได้ 61)
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -c `
  "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';"

# ตรวจสอบ row counts ทุกตาราง
docker exec cashflow-postgres psql -U cashflow_admin -d cashflowdev -f /sql/99_verify.sql
```

## ตรวจสอบ coexistence กับ hrcloud_*

```powershell
docker ps --format "table {{.Names}}`t{{.Ports}}"
# ควรเห็นทั้ง cashflow-postgres (5433) และ hrcloud_postgres (5432) รันพร้อมกัน
```

## ไฟล์สำคัญ

| ไฟล์ | คำอธิบาย |
|---|---|
| `docker/docker-compose.yml` | Container configuration |
| `docker/.env` | Credentials (ไม่ commit) |
| `sql/01_ddl_raw.sql` | DDL 44 raw_ tables |
| `scripts/seed.ts` | TypeScript seeder |
| `docs/SCHEMA.md` | โครงสร้างตาราง (ภาษาไทย) |
| `docs/SAP_FIELD_TYPE_MAP.md` | SAP→PG→MSSQL type mapping |
| `DECISIONS.md` | บันทึกการตัดสินใจ |

## ขั้นตอนต่อไป

**Step 2** — Prisma Schema + NestJS Modules (AR/AP/GL endpoints)

---

## Monorepo Quick Start (Step 1)

```powershell
# Install dependencies
pnpm install

# Start dev servers (API: 3082, Web: 3081)
pnpm dev

# Run typecheck
pnpm typecheck

# Run e2e tests
pnpm test:e2e:api
```

### Endpoints

| URL | คำอธิบาย |
|---|---|
| http://localhost:3081 | Next.js landing page |
| http://localhost:3082/api/v1 | NestJS root |
| http://localhost:3082/api/v1/health | Health check |

ดูรายละเอียดเพิ่มเติมใน [`docs/MONOREPO.md`](docs/MONOREPO.md)
