# คู่มือการใช้งาน Seed Script

## ข้อกำหนดเบื้องต้น
- Node.js 20+
- PostgreSQL container รันอยู่บน port 5433

## วิธีการรัน

```bash
cd scripts
npm install
npm run seed
```

## การรีเซ็ตข้อมูล

```bash
npm run seed:reset
```

## ตำแหน่งไฟล์ .env
Seed script อ่านค่า DATABASE_URL จาก `C:\cashflow-platform\.env` (ไม่ใช่ scripts/.env)

```
DATABASE_URL=postgresql://cashflow_admin:changeme_local_only@localhost:5433/cashflowdev
```
