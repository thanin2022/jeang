-- =============================================================================
-- ไฟล์: 02_ddl_map.sql
-- วัตถุประสงค์: สร้างตาราง map_ จำนวน 4 ตาราง สำหรับ Reference/Mapping data
-- =============================================================================

-- ---------------------------------------------------------------------------
-- map_gl_cashflow_category: แมป GL Account กับประเภท Cashflow
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS map_gl_cashflow_category;
CREATE TABLE map_gl_cashflow_category (
    ktopl           VARCHAR(4)   NOT NULL,           -- Chart of Accounts
    saknr           VARCHAR(10)  NOT NULL,           -- รหัสบัญชี GL
    cf_group         VARCHAR(20),                    -- กลุ่ม Cashflow (OPERATING/INVESTING/FINANCING)
    cf_category      VARCHAR(50),                    -- ประเภท Cashflow ละเอียด
    cf_subcategory   VARCHAR(50),                    -- ประเภทย่อย
    direction        VARCHAR(10),                    -- ทิศทาง (INFLOW/OUTFLOW)
    approved_by      VARCHAR(50),                    -- ผู้อนุมัติ
    approved_at      TIMESTAMP,                      -- วันที่อนุมัติ
    active           BOOLEAN DEFAULT TRUE,           -- สถานะใช้งาน
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (ktopl, saknr)
);

-- ---------------------------------------------------------------------------
-- map_cf_group: ประเภทกลุ่ม Cashflow (สำหรับแสดงผล)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS map_cf_group;
CREATE TABLE map_cf_group (
    cf_group          VARCHAR(20)  NOT NULL,         -- รหัสกลุ่ม (OPERATING/INVESTING/FINANCING)
    cf_group_name_en  VARCHAR(50),                   -- ชื่อกลุ่มภาษาอังกฤษ
    cf_group_name_th  VARCHAR(100),                  -- ชื่อกลุ่มภาษาไทย
    display_order     INTEGER,                       -- ลำดับแสดงผล
    color_hex         VARCHAR(7),                    -- สีสำหรับ Chart (#RRGGBB)
    PRIMARY KEY (cf_group)
);

-- ---------------------------------------------------------------------------
-- map_payment_term_rule: กฎการคำนวณจาก Payment Term Code
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS map_payment_term_rule;
CREATE TABLE map_payment_term_rule (
    zterm            VARCHAR(4)   NOT NULL,          -- รหัส Payment Term จาก SAP T052
    description_th   VARCHAR(100),                  -- คำอธิบายภาษาไทย
    net_days         INTEGER,                        -- จำนวนวันครบกำหนดชำระ
    discount1_days   INTEGER,                        -- วันรับส่วนลด 1
    discount1_pct    NUMERIC(5,3),                   -- % ส่วนลด 1
    discount2_days   INTEGER,                        -- วันรับส่วนลด 2
    discount2_pct    NUMERIC(5,3),                   -- % ส่วนลด 2
    active           BOOLEAN DEFAULT TRUE,           -- สถานะใช้งาน
    PRIMARY KEY (zterm)
);

-- ---------------------------------------------------------------------------
-- map_company_config: การตั้งค่าระดับ Company Code
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS map_company_config;
CREATE TABLE map_company_config (
    bukrs                    VARCHAR(4)   NOT NULL,  -- รหัส Company Code
    display_name             VARCHAR(100),           -- ชื่อบริษัทสำหรับแสดงผล
    functional_currency      VARCHAR(5),             -- สกุลเงินหลัก
    reporting_currency       VARCHAR(5),             -- สกุลเงินรายงาน
    min_cash_buffer          NUMERIC(15,2),          -- เงินสดขั้นต่ำที่ต้องรักษา
    credit_facility_limit    NUMERIC(15,2),          -- วงเงินสินเชื่อ
    fiscal_year_start_month  INTEGER DEFAULT 1,      -- เดือนเริ่มต้นปีบัญชี
    PRIMARY KEY (bukrs)
);
