# SAP Data Sources — Cashflow Intelligence Platform
### Technical Reference: Tables · Fields · Joins · SQL

**บริษัท 1000 จำกัด**
*สำหรับใช้เป็น spec ในการเขียน ETL / Integration Layer*

---

## โครงสร้าง GL Group ในระบบ

| GL Group | ชื่อ | ทิศทาง | แหล่งข้อมูลหลัก |
|----------|------|--------|----------------|
| CFOI1 | รับเงินจากลูกค้า | IN  | SD: Sales Order, Contract, Billing Plan |
| CFOI2 | รับเงินกู้ยืม   | IN  | TRM: Loan Drawdown |
| CFOI3 | รับเงินทุน      | IN  | FI: Manual / Capital |
| CFOO1 | จ่ายเงินเจ้าหนี้ | OUT | MM: PO → PR → MRP |
| CFOO3 | เงินเดือน       | OUT | HR: Payroll Plan |
| CFOO5 | จ่ายภาษี        | OUT | FI/CO: Tax Budget |
| CFOO7 | ค่าสาธารณูปโภค  | OUT | CO: Cost Center Budget |

---

# ═══════════════════════════════════════
# PART A — ACTUAL CASHFLOW
# ═══════════════════════════════════════

## A1 · FI Bank Posting (จ่าย/รับเงินที่ Post แล้ว)

### Tables & Fields

```
BKPF  (Accounting Document Header)
  ├─ MANDT   Client
  ├─ BUKRS   Company Code          ← filter = '1000'
  ├─ BELNR   Document Number       ← doc key
  ├─ GJAHR   Fiscal Year           ← doc key
  ├─ BLART   Document Type         ← filter: 'DZ','KZ','ZP','SA','AB'
  ├─ BUDAT   Posting Date          ← วันที่เกิดรายการจริง
  ├─ BLDAT   Document Date
  └─ WAERS   Currency

BSEG  (Accounting Document Line Item)
  ├─ MANDT, BUKRS, BELNR, GJAHR   ← join key กับ BKPF
  ├─ BUZEI   Line Item Number
  ├─ KOART   Account Type          ← 'D'=Customer, 'K'=Vendor, 'S'=GL
  ├─ KUNNR   Customer No           ← ถ้า KOART='D'
  ├─ LIFNR   Vendor No             ← ถ้า KOART='K'
  ├─ HKONT   GL Account            ← ใช้ map → CF Group
  ├─ DMBTR   Amount in Local Currency (THB)
  ├─ WRBTR   Amount in Document Currency
  ├─ WAERS   Document Currency
  └─ SHKZG   Debit/Credit          ← 'S'=Debit, 'H'=Credit
```

### JOIN & SQL

```sql
SELECT
    k.BUKRS,
    k.BELNR,
    k.GJAHR,
    k.BUDAT                                    AS cashflow_date,
    k.BLART                                    AS doc_type,
    k.WAERS                                    AS currency,
    s.BUZEI,
    s.KOART                                    AS account_type,
    COALESCE(s.KUNNR, s.LIFNR, '')            AS partner_no,
    s.HKONT                                    AS gl_account,
    CASE s.SHKZG
        WHEN 'S' THEN  s.DMBTR   -- Debit = เงินออก (จ่าย)
        WHEN 'H' THEN -s.DMBTR   -- Credit = เงินเข้า (รับ)
    END                                        AS amount_local,
    s.WRBTR                                    AS amount_doc_cur
FROM BKPF k
JOIN BSEG s
    ON  s.MANDT = k.MANDT
    AND s.BUKRS = k.BUKRS
    AND s.BELNR = k.BELNR
    AND s.GJAHR = k.GJAHR
WHERE k.BUKRS  = '1000'
  AND k.BLART  IN ('DZ','KZ','ZP','SA','AB')  -- Payment doc types
  AND k.BUDAT  BETWEEN @date_from AND @date_to
  AND s.KOART  IN ('D','K','S')               -- Customer/Vendor/GL
  AND k.STBLG  = ''                           -- ไม่ใช่ Reversal doc
```

---

## A2 · Bank Statement Lines (Electronic Bank Statement)

### Tables & Fields

```
FEBEP  (Electronic Bank Statement Items)
  ├─ BUKRS   Company Code
  ├─ HBKID   House Bank ID
  ├─ HKTID   Account ID
  ├─ BUDAT   Posting Date / Value Date
  ├─ VALUT   Value Date              ← วันที่เงินเข้า/ออกจริงใน Bank
  ├─ WRBTR   Amount
  ├─ WAERS   Currency
  ├─ SGTXT   Description / Narrative
  ├─ VORGN   Transaction Type        ← 'ZAUF'=Transfer, 'ZINS'=Interest
  └─ ZUONR   Assignment (Reference)
```

### SQL

```sql
SELECT
    BUKRS,
    HBKID, HKTID,
    VALUT   AS cashflow_date,
    WRBTR   AS amount,
    WAERS   AS currency,
    VORGN   AS transaction_type,
    SGTXT   AS description
FROM FEBEP
WHERE BUKRS = '1000'
  AND VALUT BETWEEN @date_from AND @date_to
  AND WRBTR <> 0
```

---

# ═══════════════════════════════════════
# PART B — FORECAST CASHFLOW (เงินเข้า)
# ═══════════════════════════════════════

## B1 · Sales Order → CFOI1

**Logic**: ดูจาก Schedule Line (VBEP) เพื่อให้ได้วันส่งมอบจริง
จากนั้นบวก Payment Term เพื่อคำนวณวันรับเงิน

### Tables & Fields

```
VBAK  (Sales Order Header)
  ├─ VBELN   Sales Order No         ← doc key
  ├─ VBTYP   Document Category      ← filter: 'C'=Order (ไม่ใช่ Contract)
  ├─ KUNNR   Customer No
  ├─ NETWR   Net Order Value
  ├─ WAERS   Currency
  ├─ AUDAT   Order Date
  ├─ VKORG   Sales Org
  └─ BUKRS_VF  Company Code (billing)

VBAP  (Sales Order Item)
  ├─ VBELN, POSNR                   ← join key
  ├─ MATNR   Material
  ├─ NETWR   Net Value (Item)
  ├─ KWMENG  Ordered Qty
  └─ ABGRU   Reason for Rejection   ← filter: = '' (ไม่ถูก reject)

VBEP  (Sales Order Schedule Lines)  ← ⭐ สำคัญที่สุด
  ├─ VBELN, POSNR, ETENR            ← join key
  ├─ EDATU   Confirmed Delivery Date ← วันส่งของที่แน่ๆ
  ├─ WMENG   Confirmed Qty
  ├─ BMENG   Planned Qty
  └─ LDDAT   Loading Date
```

### JOIN & SQL

```sql
SELECT
    k.VBELN                          AS sales_order_no,
    k.KUNNR                          AS customer_no,
    k.WAERS                          AS currency,
    p.POSNR                          AS item_no,
    p.MATNR                          AS material,
    e.ETENR                          AS schedule_line,
    e.EDATU                          AS delivery_date,      -- วันส่งมอบ
    -- วันรับเงิน = delivery_date + transit_days + payment_term_days
    e.WMENG                          AS confirmed_qty,
    p.NETWR / p.KWMENG * e.WMENG    AS forecast_amount     --按比例
FROM VBAK k
JOIN VBAP p
    ON  p.MANDT = k.MANDT
    AND p.VBELN = k.VBELN
JOIN VBEP e
    ON  e.MANDT = p.MANDT
    AND e.VBELN = p.VBELN
    AND e.POSNR = p.POSNR
WHERE k.VBTYP  = 'C'               -- Sales Order เท่านั้น
  AND p.ABGRU  = ''                -- ไม่ถูก reject
  AND e.WMENG  > 0                 -- มี confirmed qty
  AND e.EDATU  >= CAST(GETDATE() AS DATE)                     -- วันส่งในอนาคต
  AND e.EDATU  <= DATEADD(DAY, 365, CAST(GETDATE() AS DATE))
```

---

## B2 · Billing Plan (Contract Installment) → CFOI1

**Logic**: ใช้กับสัญญาที่กำหนดวันวางบิลล่วงหน้าแบบ Milestone / Periodic

### Tables & Fields

```
FPLA  (Billing Plan Header)
  ├─ FPLNR   Billing Plan No        ← doc key
  ├─ BPTYP   Billing Plan Type      ← '01'=Milestone, '02'=Periodic
  └─ KUNNR   Customer

FPLT  (Billing Plan Items)          ← ⭐ สำคัญ
  ├─ FPLNR                          ← join key กับ FPLA
  ├─ FPLTR   Line Item
  ├─ FKDAT   Billing Date           ← วันวางบิล (วันรับเงิน ≈ FKDAT + term)
  ├─ FAKWR   Billing Value (Amount)
  ├─ WAERS   Currency
  └─ ABSTA   Settlement Status      ← filter: '' = ยังไม่ bill
```

### JOIN & SQL

```sql
SELECT
    h.FPLNR                     AS billing_plan_no,
    h.KUNNR                     AS customer_no,
    h.BPTYP                     AS plan_type,
    i.FPLTR                     AS line_item,
    i.FKDAT                     AS billing_date,           -- วันวางบิล
    i.FAKWR                     AS forecast_amount,
    i.WAERS                     AS currency
FROM FPLA h
JOIN FPLT i
    ON  i.MANDT = h.MANDT
    AND i.FPLNR = h.FPLNR
WHERE i.ABSTA  = ''             -- ยังไม่ settle (ยังไม่ได้รับเงิน)
  AND i.FKDAT  >= CAST(GETDATE() AS DATE)
  AND i.FAKWR  > 0
```

---

## B3 · Customer Contract → CFOI1

**Logic**: Value Contract / Quantity Contract — ดึง remaining value ที่ยังไม่ถูก call off

### Tables & Fields

```
VBAK  (เหมือน B1 แต่กรอง VBTYP ต่างกัน)
  ├─ VBTYP = 'G'  Quantity Contract
  ├─ VBTYP = 'K'  Value Contract
  ├─ KDATB  Valid From
  ├─ KDATE  Valid To
  └─ NETWR  Contract Value

VBAP  (Contract Item)
  ├─ KWMENG  Target Qty
  ├─ BRGEW   Remaining Qty / Value
  └─ NETWR   Net Value
```

### SQL

```sql
SELECT
    k.VBELN     AS contract_no,
    k.KUNNR     AS customer_no,
    k.VBTYP     AS contract_type,
    k.KDATB     AS valid_from,
    k.KDATE     AS valid_to,
    k.NETWR     AS total_value,
    k.WAERS     AS currency
FROM VBAK k
WHERE k.VBTYP IN ('G','K','WK')    -- Contract types
  AND k.KDATE  >= CAST(GETDATE() AS DATE)     -- ยังไม่หมดอายุ
```

---

## B4 · Bank Loan Drawdown → CFOI2

### Tables & Fields

```
VDKXPF  (Financial Transaction Header - TRM)
  ├─ RFHA     Transaction No         ← doc key
  ├─ RFHAZTYP Activity Type          ← 'L'=Loan, 'B'=Bond
  ├─ VALUT    Value Date (Start)
  ├─ FANOW    Nominal Amount
  ├─ WAERS    Currency
  └─ RFGEBER  Principal (Counterparty)

VDKXSF  (Payment Schedule - TRM)    ← ⭐ สำคัญ
  ├─ RFHA                            ← join key
  ├─ FHAZTYP  Flow Type:
  │            '1' = Drawdown (เงินเข้า CFOI2)
  │            '2' = Repayment (เงินออก)
  │            '3' = Interest (เงินออก)
  ├─ FVDT     Due Date               ← วันที่เงินเคลื่อนไหว
  ├─ FANOW    Payment Amount
  └─ WAERS    Currency
```

### JOIN & SQL

```sql
-- Loan Drawdown (เงินเข้า CFOI2)
SELECT
    h.RFHA                      AS transaction_no,
    h.RFGEBER                   AS counterparty,
    s.FVDT                      AS cashflow_date,
    s.FANOW                     AS forecast_amount,
    s.WAERS                     AS currency,
    'CFOI2'                     AS cf_group,
    'IN'                        AS direction
FROM VDKXPF h
JOIN VDKXSF s
    ON  s.MANDT = h.MANDT
    AND s.RFHA  = h.RFHA
WHERE h.RFHAZTYP = 'L'          -- Loan
  AND s.FHAZTYP  = '1'          -- Drawdown เท่านั้น
  AND s.FVDT     >= CAST(GETDATE() AS DATE)

UNION ALL

-- Loan Repayment + Interest (เงินออก CFOO)
SELECT
    h.RFHA, h.RFGEBER,
    s.FVDT, -s.FANOW,           -- negative = เงินออก
    s.WAERS,
    'CFOO_LOAN', 'OUT'
FROM VDKXPF h
JOIN VDKXSF s ON s.RFHA = h.RFHA AND s.MANDT = h.MANDT
WHERE h.RFHAZTYP = 'L'
  AND s.FHAZTYP  IN ('2','3')   -- Repayment + Interest
  AND s.FVDT     >= CAST(GETDATE() AS DATE)
```

---

# ═══════════════════════════════════════
# PART C — FORECAST CASHFLOW (เงินออก)
# ═══════════════════════════════════════

## C1 · Purchase Order → CFOO1 (Priority 1 — Committed ที่สุด)

### Tables & Fields

```
EKKO  (PO Header)
  ├─ EBELN   PO Number              ← doc key
  ├─ LIFNR   Vendor No
  ├─ WAERS   Currency
  ├─ BEDAT   PO Date
  ├─ LOEKZ   Delete Flag            ← filter: = ''
  └─ BSTYP   PO Category            ← 'F'=PO, 'K'=Contract

EKPO  (PO Item)
  ├─ EBELN, EBELP                   ← join key
  ├─ MATNR   Material
  ├─ NETPR   Net Price (per unit)
  ├─ MENGE   Order Qty
  ├─ MEINS   Unit
  ├─ LOEKZ   Delete Flag            ← filter: = ''
  └─ ELIKZ   Delivery Complete      ← filter: = '' (ยังไม่ครบ)

EKET  (PO Delivery Schedule)        ← ⭐ สำคัญ
  ├─ EBELN, EBELP, ETENR            ← join key
  ├─ EINDT   Delivery Date          ← วันที่ Vendor ต้องส่งของ
  ├─ MENGE   Scheduled Qty
  └─ WEMNG   GR Qty (already received)
```

### JOIN & SQL

```sql
SELECT
    k.EBELN                              AS po_no,
    k.LIFNR                              AS vendor_no,
    k.WAERS                              AS currency,
    p.EBELP                              AS po_item,
    p.MATNR                              AS material,
    e.ETENR                              AS schedule_line,
    e.EINDT                              AS delivery_date,       -- วันรับของ
    -- วันจ่ายเงิน = delivery_date + payment_term_days
    (e.MENGE - e.WEMNG)                 AS open_qty,
    (e.MENGE - e.WEMNG) * p.NETPR       AS forecast_amount,     -- ยังจ่ายไม่ครบ
    'PO'                                 AS source
FROM EKKO k
JOIN EKPO p
    ON  p.MANDT = k.MANDT
    AND p.EBELN = k.EBELN
JOIN EKET e
    ON  e.MANDT = p.MANDT
    AND e.EBELN = p.EBELN
    AND e.EBELP = p.EBELP
WHERE k.LOEKZ       = ''              -- PO ไม่ถูกลบ
  AND p.LOEKZ       = ''              -- Item ไม่ถูกลบ
  AND p.ELIKZ       = ''              -- ยังไม่ delivery complete
  AND e.EINDT       >= CAST(GETDATE() AS DATE)   -- ยังไม่ถึงกำหนด
  AND (e.MENGE - e.WEMNG) > 0        -- ยังมี open qty
  AND k.BSTYP       = 'F'            -- Standard PO เท่านั้น
```

---

## C2 · Purchase Requisition → CFOO1 (Priority 2 — ยังไม่มี PO)

### Tables & Fields

```
EBAN  (Purchase Requisition)
  ├─ BANFN   PR Number              ← doc key
  ├─ BNFPO   PR Item
  ├─ LIFNR   Preferred Vendor
  ├─ MATNR   Material
  ├─ MENGE   Qty
  ├─ NETPR   Expected Price
  ├─ LFDAT   Delivery Date          ← วันที่ต้องการของ
  ├─ EBELN   PO Number              ← ⭐ = '' หมายความว่ายังไม่มี PO
  ├─ LOEKZ   Delete Flag            ← filter: = ''
  └─ ESTKZ   Requisition Category   ← 'B'=MRP, 'U'=Manual
```

### SQL

```sql
SELECT
    r.BANFN                     AS pr_no,
    r.BNFPO                     AS pr_item,
    r.LIFNR                     AS vendor_no,
    r.MATNR                     AS material,
    r.MENGE                     AS qty,
    r.NETPR                     AS unit_price,
    r.MENGE * r.NETPR           AS forecast_amount,
    r.LFDAT                     AS delivery_date,      -- วันที่ต้องการ
    r.ESTKZ                     AS source_type,        -- 'B'=MRP
    'PR'                        AS source
FROM EBAN r
WHERE r.EBELN  = ''             -- ⭐ ยังไม่มี PO (ถ้ามี PO แล้วให้ใช้ C1 แทน)
  AND r.LOEKZ  = ''             -- ไม่ถูกลบ
  AND r.LFDAT  >= CAST(GETDATE() AS DATE)
  AND r.MENGE  > 0
```

---

## C3 · MRP Planned Orders → CFOO1 (Priority 3 — ยังไม่มี PR/PO)

### Tables & Fields

```
PLAF  (Planned Order)
  ├─ PLNUM   Planned Order No       ← doc key
  ├─ MATNR   Material
  ├─ WERKS   Plant
  ├─ PSMNG   Order Qty
  ├─ PEDTR   End Date (due)         ← วันที่ต้องการของ
  ├─ PSTTR   Start Date
  ├─ LZEIN   Planned Delivery Time  ← Lead time (วัน)
  ├─ KZEBA   PR Created Flag        ← ⭐ 'X' = มี PR แล้ว → ข้ามแถวนี้
  ├─ KZEBI   PO Created Flag        ← ⭐ 'X' = มี PO แล้ว → ข้ามแถวนี้
  └─ STATU   Status                 ← filter: <> 'D' (ไม่ถูกลบ)
```

### SQL

```sql
SELECT
    p.PLNUM                     AS planned_order_no,
    p.MATNR                     AS material,
    p.WERKS                     AS plant,
    p.PSMNG                     AS qty,
    p.PEDTR                     AS delivery_date,      -- วันที่ต้องการ
    p.LZEIN                     AS lead_time_days,
    'MRP'                       AS source
FROM PLAF p
WHERE p.KZEBA  = ''             -- ⭐ ยังไม่มี PR
  AND p.KZEBI  = ''             -- ⭐ ยังไม่มี PO
  AND p.STATU  <> 'D'          -- ไม่ถูกลบ
  AND p.PEDTR  >= CAST(GETDATE() AS DATE)
  AND p.PSMNG  > 0
```

---

## C3 · ALTERNATIVE: ใช้ MDTB (MD04 Snapshot) แทน — De-duplicate อัตโนมัติ

> SAP เก็บ snapshot ของ MD04 ใน MDTB โดย **แต่ละ Requirement จะปรากฏครั้งเดียว**
> ระบบ SAP จัดการ Priority (PO > PR > PlannedOrder) ให้อัตโนมัติ

```
MDTB  (MRP Table)
  ├─ MATNR   Material
  ├─ WERKS   Plant
  ├─ BSTYP   Element Type:
  │            'BA' = Planned Order
  │            'BB' = Purchase Requisition
  │            'NB' = Purchase Order (Normal)
  │            'UB' = Stock Transfer Order
  │            'WA' = Goods Issue (Demand)
  ├─ PDATV   Date                   ← วันที่คาดว่าจะเกิด
  ├─ BSTMG   Qty
  ├─ PLNUM   Planned Order Ref      ← ถ้า BSTYP='BA'
  ├─ BANFN   PR Ref                 ← ถ้า BSTYP='BB'
  └─ EBELN   PO Ref                 ← ถ้า BSTYP='NB'
```

### SQL

```sql
SELECT
    MATNR, WERKS,
    BSTYP                       AS element_type,
    PDATV                       AS due_date,
    BSTMG                       AS qty,
    PLNUM, BANFN, EBELN,
    CASE BSTYP
        WHEN 'BA' THEN 'MRP'
        WHEN 'BB' THEN 'PR'
        WHEN 'NB' THEN 'PO'
    END                         AS source
FROM MDTB
WHERE BSTYP IN ('BA','BB','NB')  -- Supply elements (เงินออก)
  AND PDATV  >= CAST(GETDATE() AS DATE)
ORDER BY PDATV, MATNR
```

---

## C4 · Salary & Wages (Plan) → CFOO3

### Tables & Fields

```
PA0008  (HR Basic Pay)
  ├─ PERNR   Employee No            ← doc key
  ├─ BEGDA   Valid From
  ├─ ENDDA   Valid To               ← filter: >= CAST(GETDATE() AS DATE)
  ├─ TRFGR   Pay Grade
  ├─ TRFST   Pay Step
  ├─ LGA01-LGA20  Wage Type
  └─ BET01-BET20  Wage Amount       ← ⭐ เงินเดือนต่อ Wage Type
```

### SQL

```sql
-- Sum เงินเดือนต่อเดือน (จาก Wage Types ทั้งหมด)
SELECT
    PERNR,
    BEGDA, ENDDA,
    -- Wage Types หลักๆ ที่เป็น Base Pay
    BET01 + BET02 + BET03 + BET04 + BET05   AS monthly_salary
FROM PA0008
WHERE ENDDA >= CAST(GETDATE() AS DATE)    -- ยังมีผล
  AND BEGDA <= CAST(GETDATE() AS DATE)
  -- จะต้อง expand เป็นรายเดือนตาม BEGDA-ENDDA ใน ETL layer
```

> **Note**: PA0008 ให้ Rate ต่อเดือน ต้อง expand เป็น monthly rows ใน ETL
> แล้ว aggregate ตาม Cost Center (ใช้ PA0001.KOSTL ร่วมกัน)

```
PA0001  (HR Organizational Assignment)
  ├─ PERNR   Employee No
  ├─ KOSTL   Cost Center            ← ใช้ map → CF Group CFOO3
  ├─ WERKS   Plant/Location
  └─ BEGDA, ENDDA
```

---

## C5 · Overhead / Run Plan Cost → CFOO7

### Tables & Fields

```
COSS  (Cost Center: Secondary Cost Totals)
COSP  (Cost Center: Primary Cost Totals)
  ├─ MANDT, KOKRS  Controlling Area ← '1000'
  ├─ OBJNR  Object Number           ← format: 'KS{BUKRS}{KOSTL}'
  ├─ GJAHR  Fiscal Year
  ├─ WRTTP  Value Type:
  │           '1' = Plan (Budget)   ← ⭐ ใช้ WRTTP='1' สำหรับ Forecast
  │           '4' = Actual
  ├─ VERSN  Plan Version            ← '000' = Official Plan
  ├─ KSTAR  Cost Element (GL Account)
  └─ WKG001-WKG016  Period Amounts  ← Period 1=Jan ... 12=Dec
```

### SQL

```sql
SELECT
    SUBSTRING(OBJNR, 5, 4)          AS cost_center,  -- extract from KS1000XXXX
    GJAHR                        AS fiscal_year,
    KSTAR                        AS cost_element,
    WKG001 AS p01, WKG002 AS p02, WKG003 AS p03,
    WKG004 AS p04, WKG005 AS p05, WKG006 AS p06,
    WKG007 AS p07, WKG008 AS p08, WKG009 AS p09,
    WKG010 AS p10, WKG011 AS p11, WKG012 AS p12
FROM COSP
WHERE KOKRS = '1000'
  AND GJAHR = @fiscal_year
  AND WRTTP = '1'               -- Plan (Budget)
  AND VERSN = '000'             -- Official version
  AND OBJNR LIKE 'KS1000%'     -- Cost Centers ของ Company 1000

-- UNPIVOT periods → rows ใน ETL layer
```

---

# ═══════════════════════════════════════
# PART D — PARTNER MASTER
# ═══════════════════════════════════════

## D1 · Customer Master

### Tables & Fields

```
KNA1  (Customer General Data)
  ├─ KUNNR   Customer No            ← doc key
  ├─ NAME1   Name
  ├─ LAND1   Country
  └─ WAERS   Default Currency

KNB1  (Customer per Company Code)
  ├─ KUNNR, BUKRS                   ← join key
  ├─ ZTERM   Payment Terms Code     ← ⭐ ใช้ map → cfg_partner_payment_config
  ├─ ZWELS   Payment Methods
  └─ AKONT   Reconciliation Account
```

### JOIN & SQL

```sql
SELECT
    a.KUNNR                     AS customer_no,
    a.NAME1                     AS customer_name,
    a.LAND1                     AS country,
    a.WAERS                     AS currency,
    b.ZTERM                     AS payment_term_code,
    b.ZWELS                     AS payment_method,
    'C'                         AS partner_type
FROM KNA1 a
JOIN KNB1 b
    ON  b.MANDT = a.MANDT
    AND b.KUNNR = a.KUNNR
    AND b.BUKRS = '1000'
WHERE a.MANDT = @mandt
```

---

## D2 · Vendor Master

### Tables & Fields

```
LFA1  (Vendor General Data)
  ├─ LIFNR   Vendor No
  ├─ NAME1   Name
  ├─ LAND1   Country
  └─ WAERS   Currency

LFB1  (Vendor per Company Code)
  ├─ LIFNR, BUKRS                   ← join key
  ├─ ZTERM   Payment Terms Code     ← ⭐
  ├─ ZWELS   Payment Methods
  └─ AKONT   Reconciliation Account
```

### JOIN & SQL

```sql
SELECT
    a.LIFNR                     AS vendor_no,
    a.NAME1                     AS vendor_name,
    a.LAND1                     AS country,
    a.WAERS                     AS currency,
    b.ZTERM                     AS payment_term_code,
    b.ZWELS                     AS payment_method,
    'V'                         AS partner_type
FROM LFA1 a
JOIN LFB1 b
    ON  b.MANDT = a.MANDT
    AND b.LIFNR = a.LIFNR
    AND b.BUKRS = '1000'
WHERE a.MANDT = @mandt
```

---

# ═══════════════════════════════════════
# PART E — PAYMENT TERMS
# ═══════════════════════════════════════

## E1 · Payment Terms Definition

### Tables & Fields

```
T052  (Terms of Payment)
  ├─ ZTERM   Payment Term Code      ← doc key  (e.g. 'NT30','Z030')
  ├─ ZTAGG   Day Limit
  ├─ ZBD1T   Cash Discount Days 1
  ├─ ZBD2T   Cash Discount Days 2
  └─ ZBD3T   Net Payment Days       ← ⭐ วันครบกำหนดชำระ (Net Days)

T052U  (Payment Terms Text)
  ├─ ZTERM, SPRAS                   ← join key
  └─ TEXT1   Description
```

### JOIN & SQL

```sql
SELECT
    t.ZTERM                     AS payment_term_code,
    t.ZBD3T                     AS net_days,           -- Net payment days
    t.ZBD1T                     AS discount_days_1,
    t.ZBD2T                     AS discount_days_2,
    u.TEXT1                     AS description
FROM T052 t
LEFT JOIN T052U u
    ON  u.MANDT = t.MANDT
    AND u.ZTERM = t.ZTERM
    AND u.SPRAS = 'TH'          -- Thai description
WHERE t.MANDT = @mandt
```

---

# ═══════════════════════════════════════
# PART F — GL ACCOUNT MAPPING
# ═══════════════════════════════════════

## F1 · GL Account → CF Group Mapping

### Tables & Fields

```
SKA1  (GL Account Master - Chart of Accounts)
  ├─ KTOPL   Chart of Accounts      ← 'INT' or company-specific
  ├─ SAKNR   GL Account Number      ← doc key
  └─ KTOKS   Account Group

SKAT  (GL Account Descriptions)
  ├─ KTOPL, SAKNR, SPRAS            ← join key
  ├─ TXT20   Short Text
  └─ TXT50   Long Text

-- Custom Mapping Table (สร้างเองใน Platform DB):
cf_gl_account_mapping
  ├─ saknr        GL Account
  ├─ cf_group     CFOI1 / CFOO1 / ...
  └─ description
```

### JOIN & SQL

```sql
SELECT
    a.SAKNR                     AS gl_account,
    a.KTOKS                     AS account_group,
    t.TXT50                     AS gl_description
FROM SKA1 a
LEFT JOIN SKAT t
    ON  t.MANDT  = a.MANDT
    AND t.KTOPL  = a.KTOPL
    AND t.SAKNR  = a.SAKNR
    AND t.SPRAS  = 'TH'
WHERE a.KTOPL = 'INT'           -- Chart of accounts
  AND a.MANDT = @mandt
```

---

# ═══════════════════════════════════════
# PART G — DE-DUPLICATION: PO vs MRP
# ═══════════════════════════════════════

## G1 · ปัญหา

```
MRP Run สร้าง → PLAF (Planned Order)
                    ↓ Buyer คลิก Convert
               EBAN (Purchase Requisition)   → PLAF.KZEBA = 'X'
                    ↓ Buyer คลิก Convert
               EKKO+EKPO+EKET (PO)           → EBAN.EBELN ≠ ''

ถ้าดึงทั้ง 3 มารวม = นับซ้ำ 3 เท่า
```

## G2 · Conversion Flags (Fields สำคัญ)

| Table | Field | ค่า | ความหมาย |
|-------|-------|-----|---------|
| PLAF | `KZEBA` | `'X'` | PR ถูกสร้างจาก Planned Order นี้แล้ว → **ข้าม PLAF** |
| PLAF | `KZEBI` | `'X'` | PO ถูกสร้างจาก Planned Order นี้แล้ว → **ข้าม PLAF** |
| EBAN | `EBELN` | ≠ `''` | PR ถูก Convert เป็น PO แล้ว → **ข้าม EBAN** |

## G3 · Full De-duplicated Query (UNION 3 Layers)

```sql
-- ════════════════════════════════════════
-- Layer 1: PO (Priority สูงสุด)
-- ════════════════════════════════════════
SELECT
    'PO'    AS source,
    k.EBELN AS ref_no,
    k.LIFNR AS vendor_no,
    e.EINDT AS due_date,
    (e.MENGE - e.WEMNG) * p.NETPR AS open_amount,
    k.WAERS AS currency
FROM EKKO k
JOIN EKPO p ON p.EBELN=k.EBELN AND p.MANDT=k.MANDT
JOIN EKET e ON e.EBELN=p.EBELN AND e.EBELP=p.EBELP AND e.MANDT=p.MANDT
WHERE k.LOEKZ='' AND p.LOEKZ='' AND p.ELIKZ=''
  AND e.EINDT >= CAST(GETDATE() AS DATE)
  AND (e.MENGE - e.WEMNG) > 0

UNION ALL

-- ════════════════════════════════════════
-- Layer 2: PR ที่ยังไม่มี PO
-- ════════════════════════════════════════
SELECT
    'PR'    AS source,
    r.BANFN AS ref_no,
    r.LIFNR AS vendor_no,
    r.LFDAT AS due_date,
    r.MENGE * r.NETPR AS open_amount,
    'THB'   AS currency
FROM EBAN r
WHERE r.EBELN = ''             -- ⭐ ยังไม่มี PO
  AND r.LOEKZ = ''
  AND r.LFDAT >= CAST(GETDATE() AS DATE)

UNION ALL

-- ════════════════════════════════════════
-- Layer 3: Planned Order ที่ยังไม่มี PR/PO
-- ════════════════════════════════════════
SELECT
    'MRP'   AS source,
    p.PLNUM AS ref_no,
    ''      AS vendor_no,      -- ยังไม่รู้ vendor
    p.PEDTR AS due_date,
    0       AS open_amount,    -- ยังไม่มีราคา → ใช้ Standard Cost แทน
    'THB'   AS currency
FROM PLAF p
WHERE p.KZEBA = ''             -- ⭐ ยังไม่มี PR
  AND p.KZEBI = ''             -- ⭐ ยังไม่มี PO
  AND p.STATU <> 'D'
  AND p.PEDTR >= CAST(GETDATE() AS DATE)
```

## G4 · Timeline ของแต่ละ Source

```
Today
  │
  ├── < 2 สัปดาห์ ──→  PO เป็นหลัก   (EKET.EINDT)     ← Committed
  │
  ├── 2 สัปดาห์ – 2 เดือน ──→  PR + PO      (EBAN.LFDAT)   ← Semi-committed
  │
  ├── 2 – 6 เดือน ──→  Planned Order  (PLAF.PEDTR)     ← MRP Suggestion
  │
  └── > 6 เดือน ──→  Budget / SOP / IBP                ← ประมาณการ
```

---

# ═══════════════════════════════════════
# PART H — CURRENCY CONVERSION
# ═══════════════════════════════════════

## H1 · Exchange Rate Table

```
TCURR  (Exchange Rates)
  ├─ KURST   Rate Type              ← 'M'=Average, 'B'=Buying, 'G'=Selling
  ├─ FCURR   From Currency          ← e.g. 'USD'
  ├─ TCURR   To Currency            ← 'THB'
  ├─ GDATU   Valid Date             ← ใช้ date ล่าสุดที่ <= cashflow_date
  └─ UKURS   Exchange Rate          ← ⭐ ตัวเลข rate
```

### SQL (หา rate ล่าสุด)

```sql
SELECT TOP 1 UKURS AS rate
FROM TCURR
WHERE KURST = 'M'
  AND FCURR = @from_currency
  AND TCURR = 'THB'
  AND GDATU <= @cashflow_date
ORDER BY GDATU DESC
```

---

# ═══════════════════════════════════════
# SUMMARY: Data Sources Map
# ═══════════════════════════════════════

```
Platform Table          ← SAP Tables                    Module
──────────────────────────────────────────────────────────────────
cf_cashflow_actual      ← BKPF + BSEG                   FI
                        ← FEBEP                          FI-BL

cf_cashflow_forecast    ← VBAK + VBAP + VBEP  [CFOI1]  SD
  (Inflow)              ← FPLA + FPLT          [CFOI1]  SD
                        ← VDKXPF + VDKXSF     [CFOI2]  TRM

cf_cashflow_forecast    ← EKKO + EKPO + EKET  [CFOO1]  MM (Prio 1)
  (Outflow)             ← EBAN (EBELN='')     [CFOO1]  MM (Prio 2)
                        ← PLAF (KZEBA='')     [CFOO1]  MM/PP (Prio 3)
                        ← PA0008 + PA0001     [CFOO3]  HR
                        ← COSP / COSS         [CFOO7]  CO
                        ← VDKXSF (FHAZTYP=2) [CFOO]   TRM

partner_master          ← KNA1 + KNB1                  FI-AR
                        ← LFA1 + LFB1                  FI-AP

cfg_partner_pay_config  ← KNB1.ZTERM / LFB1.ZTERM      FI
                        ← T052 + T052U                 FI

cf_gl_account_mapping   ← SKA1 + SKAT                  FI-GL

currency_rates          ← TCURR                        FI
```

---

*Cashflow Intelligence Platform — SAP Integration Spec v1.0*
*พร้อมใช้เป็น Reference สำหรับการเขียน ETL / RFC / OData Service*
