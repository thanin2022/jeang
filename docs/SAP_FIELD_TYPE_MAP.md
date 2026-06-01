# ตารางแมปประเภทข้อมูล SAP → PostgreSQL → MSSQL 2014

| SAP ABAP Type | PostgreSQL 16 (Dev) | MSSQL 2014 (Prod) | หมายเหตุ |
|---|---|---|---|
| CHAR(n) | VARCHAR(n) | NVARCHAR(n) | ข้อความยาวคงที่ |
| NUMC(n) | VARCHAR(n) | NVARCHAR(n) | ตัวเลขเก็บเป็นข้อความ (รักษา leading zero เช่น เลขที่เอกสาร) |
| DEC(n,m) | NUMERIC(n,m) | DECIMAL(n,m) | ตัวเลขทศนิยม |
| CURR(n,m) | NUMERIC(n,m) | DECIMAL(n,m) | จำนวนเงิน |
| QUAN(n,m) | NUMERIC(n,m) | DECIMAL(n,m) | ปริมาณ |
| DATS | DATE | DATE | วันที่ (YYYYMMDD ใน SAP, real DATE ใน DB) |
| TIMS | TIME | TIME(0) | เวลา (HHMMSS ใน SAP) |
| INT4 | INTEGER | INT | จำนวนเต็ม 4 bytes |
| LANG | CHAR(1) | NCHAR(1) | รหัสภาษา |
| CUKY | VARCHAR(5) | NVARCHAR(5) | รหัสสกุลเงิน |
| UNIT | VARCHAR(3) | NVARCHAR(3) | หน่วยการวัด |
| CLNT | VARCHAR(3) | NVARCHAR(3) | รหัส Client SAP |

## หมายเหตุการ Migration ไป MSSQL 2014

1. `BIGSERIAL` → `BIGINT IDENTITY(1,1)` ใน MSSQL
2. `BOOLEAN` → `BIT` ใน MSSQL
3. `TEXT` → `NVARCHAR(MAX)` ใน MSSQL
4. `CURRENT_TIMESTAMP` → `GETDATE()` ใน MSSQL
5. `DEFAULT TRUE/FALSE` → `DEFAULT 1/0` ใน MSSQL
6. `ON CONFLICT DO NOTHING` → `MERGE` หรือ `IF NOT EXISTS` ใน MSSQL

## ตัวอย่าง Column Comment ที่ใช้

```sql
waers VARCHAR(5),  -- SAP: CUKY(5) รหัสสกุลเงิน
dmbtr NUMERIC(13,2),  -- SAP: CURR(13,2) จำนวนเงินสกุลท้องถิ่น
budat DATE,  -- SAP: DATS วันที่ Posting
```
