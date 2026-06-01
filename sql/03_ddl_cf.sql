-- =============================================================================
-- ไฟล์: 03_ddl_cf.sql
-- วัตถุประสงค์: สร้างตาราง cf_ จำนวน 4 ตาราง — Canonical Cashflow Model
-- =============================================================================

-- ---------------------------------------------------------------------------
-- cf_cashflow_actual: ข้อมูล Cashflow จริง (จาก BKPF/BSEG/FEBEP)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS cf_cashflow_actual;
CREATE TABLE cf_cashflow_actual (
    cf_id               BIGSERIAL    NOT NULL,       -- Surrogate Key
    company_code        VARCHAR(4),                  -- รหัส Company Code
    fiscal_year         INTEGER,                     -- ปีบัญชี
    fiscal_period       INTEGER,                     -- งวดบัญชี
    cashflow_date       DATE         NOT NULL,       -- วันที่ Cashflow
    cashflow_year_month VARCHAR(7),                  -- รูปแบบ YYYY-MM
    source_doc_type     VARCHAR(20),                 -- ประเภทเอกสารต้นทาง (BKPF/FEBEP ฯลฯ)
    source_doc_no       VARCHAR(20),                 -- เลขที่เอกสารต้นทาง
    source_doc_year     INTEGER,                     -- ปีบัญชีเอกสารต้นทาง
    source_doc_line     INTEGER,                     -- เลขที่บรรทัดเอกสารต้นทาง
    gl_account          VARCHAR(10),                 -- รหัส GL Account
    cf_group            VARCHAR(20),                 -- กลุ่ม Cashflow (OPERATING/INVESTING/FINANCING)
    cf_category         VARCHAR(50),                 -- ประเภท Cashflow ละเอียด
    direction           VARCHAR(10),                 -- ทิศทาง (INFLOW/OUTFLOW)
    partner_type        CHAR(1),                     -- ประเภทคู่ค้า (C=ลูกค้า, V=Vendor, B=ธนาคาร, O=อื่น)
    partner_no          VARCHAR(10),                 -- รหัสคู่ค้า
    partner_name        VARCHAR(100),                -- ชื่อคู่ค้า
    amount_local        NUMERIC(15,2),               -- จำนวนเงิน (สกุลท้องถิ่น THB)
    amount_doc          NUMERIC(15,2),               -- จำนวนเงิน (สกุลเงินเอกสาร)
    currency_local      VARCHAR(5),                  -- สกุลเงินท้องถิ่น
    currency_doc        VARCHAR(5),                  -- สกุลเงินเอกสาร
    exchange_rate       NUMERIC(9,5),                -- อัตราแลกเปลี่ยน
    cost_center         VARCHAR(10),                 -- Cost Center
    profit_center       VARCHAR(10),                 -- Profit Center
    text                VARCHAR(100),                -- ข้อความอธิบาย
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cf_id)
);

-- ---------------------------------------------------------------------------
-- cf_cashflow_forecast: ข้อมูล Cashflow คาดการณ์ (จาก SO/PO/Open AR/AP/MRP/Budget)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS cf_cashflow_forecast;
CREATE TABLE cf_cashflow_forecast (
    cf_id               BIGSERIAL    NOT NULL,       -- Surrogate Key
    company_code        VARCHAR(4),                  -- รหัส Company Code
    forecast_date       DATE         NOT NULL,       -- วันที่คาดการณ์
    forecast_year_month VARCHAR(7),                  -- รูปแบบ YYYY-MM
    source_type         VARCHAR(20),                 -- แหล่งข้อมูล (SO/PO/OPEN_AR/OPEN_AP/MRP/BUDGET/OVERRIDE)
    source_doc_no       VARCHAR(20),                 -- เลขที่เอกสารต้นทาง
    source_doc_line     INTEGER,                     -- เลขที่บรรทัด
    confidence          VARCHAR(20),                 -- ระดับความมั่นใจ (HIGH/MEDIUM/LOW)
    scenario_code       VARCHAR(20) DEFAULT 'BASE',  -- รหัส Scenario
    cf_group            VARCHAR(20),                 -- กลุ่ม Cashflow
    cf_category         VARCHAR(50),                 -- ประเภท Cashflow
    direction           VARCHAR(10),                 -- ทิศทาง (INFLOW/OUTFLOW)
    partner_type        CHAR(1),                     -- ประเภทคู่ค้า
    partner_no          VARCHAR(10),                 -- รหัสคู่ค้า
    partner_name        VARCHAR(100),                -- ชื่อคู่ค้า
    amount_local        NUMERIC(15,2),               -- จำนวนเงินคาดการณ์ (THB)
    currency_local      VARCHAR(5),                  -- สกุลเงินท้องถิ่น
    text                VARCHAR(100),                -- ข้อความอธิบาย
    is_overridden       BOOLEAN DEFAULT FALSE,       -- ถูก Override หรือไม่
    override_id         BIGINT,                      -- FK ไปยัง cf_forecast_override
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (cf_id)
);

-- ---------------------------------------------------------------------------
-- cf_cashflow_scenario: นิยาม Scenario การคาดการณ์
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS cf_cashflow_scenario;
CREATE TABLE cf_cashflow_scenario (
    scenario_code       VARCHAR(20)  NOT NULL,       -- รหัส Scenario (BASE/OPTIMISTIC/PESSIMISTIC)
    scenario_name       VARCHAR(100),                -- ชื่อ Scenario
    description         TEXT,                        -- รายละเอียด
    adjustment_factor   NUMERIC(5,4) DEFAULT 1.0000, -- ปัจจัยปรับ (1.0=ไม่ปรับ, 1.1=+10%, 0.85=-15%)
    is_default          BOOLEAN DEFAULT FALSE,       -- เป็น Default Scenario หรือไม่
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (scenario_code)
);

-- ---------------------------------------------------------------------------
-- cf_forecast_override: การปรับแก้ Forecast ด้วยมือ
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS cf_forecast_override;
CREATE TABLE cf_forecast_override (
    override_id         BIGSERIAL    NOT NULL,       -- Surrogate Key
    company_code        VARCHAR(4),                  -- รหัส Company Code
    forecast_date       DATE,                        -- วันที่ Forecast ที่ปรับ
    cf_category         VARCHAR(50),                 -- ประเภท Cashflow ที่ปรับ
    original_amount     NUMERIC(15,2),               -- จำนวนเงินเดิม
    override_amount     NUMERIC(15,2),               -- จำนวนเงินที่ปรับ
    reason              TEXT,                        -- เหตุผล
    requested_by        VARCHAR(50),                 -- ผู้ขอปรับ
    requested_at        TIMESTAMP,                   -- วันที่ขอ
    approval_status     VARCHAR(20),                 -- สถานะอนุมัติ (PENDING/APPROVED/REJECTED)
    approved_by         VARCHAR(50),                 -- ผู้อนุมัติ
    approved_at         TIMESTAMP,                   -- วันที่อนุมัติ
    active              BOOLEAN DEFAULT TRUE,        -- สถานะใช้งาน
    PRIMARY KEY (override_id)
);
