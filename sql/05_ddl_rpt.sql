-- =============================================================================
-- ไฟล์: 05_ddl_rpt.sql
-- วัตถุประสงค์: สร้างตาราง rpt_ จำนวน 4 ตาราง — Pre-aggregated Reporting Tables
-- =============================================================================

-- ---------------------------------------------------------------------------
-- rpt_dashboard_summary: สรุปข้อมูล Dashboard รายวัน
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS rpt_dashboard_summary;
CREATE TABLE rpt_dashboard_summary (
    summary_date                DATE         NOT NULL,   -- วันที่ของ Snapshot
    opening_balance             NUMERIC(15,2),            -- ยอดเงินสดเปิด
    closing_balance_forecast    NUMERIC(15,2),            -- ยอดเงินสดปิด (คาดการณ์)
    total_inflow_12m            NUMERIC(15,2),            -- Inflow รวม 12 เดือน
    total_outflow_12m           NUMERIC(15,2),            -- Outflow รวม 12 เดือน
    min_balance_12m             NUMERIC(15,2),            -- ยอดเงินสดต่ำสุด 12 เดือน
    min_balance_month           VARCHAR(7),               -- เดือนที่เงินสดต่ำสุด (YYYY-MM)
    ar_total                    NUMERIC(15,2),            -- ยอด AR รวม
    ap_total                    NUMERIC(15,2),            -- ยอด AP รวม
    dso                         NUMERIC(5,1),             -- Days Sales Outstanding
    dpo                         NUMERIC(5,1),             -- Days Payable Outstanding
    dio                         NUMERIC(5,1),             -- Days Inventory Outstanding
    refreshed_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (summary_date)
);

-- ---------------------------------------------------------------------------
-- rpt_monthly_matrix: เมทริกซ์ Cashflow รายเดือน (Actual vs Forecast vs Budget)
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS rpt_monthly_matrix;
CREATE TABLE rpt_monthly_matrix (
    matrix_id           BIGSERIAL    NOT NULL,       -- Surrogate Key
    period_year_month   VARCHAR(7),                  -- รูปแบบ YYYY-MM
    cf_group            VARCHAR(20),                 -- กลุ่ม Cashflow
    cf_category         VARCHAR(50),                 -- ประเภท Cashflow
    direction           VARCHAR(10),                 -- ทิศทาง (INFLOW/OUTFLOW)
    actual_amount       NUMERIC(15,2),               -- ยอดจริง
    forecast_amount     NUMERIC(15,2),               -- ยอดคาดการณ์
    budget_amount       NUMERIC(15,2),               -- ยอดงบประมาณ
    variance_amount     NUMERIC(15,2),               -- ส่วนต่าง (Actual - Budget)
    scenario_code       VARCHAR(20),                 -- รหัส Scenario
    refreshed_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (matrix_id)
);

-- ---------------------------------------------------------------------------
-- rpt_liquidity_kpi: KPI ด้านสภาพคล่องรายวัน
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS rpt_liquidity_kpi;
CREATE TABLE rpt_liquidity_kpi (
    kpi_date            DATE         NOT NULL,       -- วันที่
    kpi_code            VARCHAR(30)  NOT NULL,       -- รหัส KPI (CASH_RATIO/CURRENT_RATIO/DSO/DPO ฯลฯ)
    kpi_value           NUMERIC(15,4),               -- ค่า KPI
    threshold_warning   NUMERIC(15,4),               -- เกณฑ์เตือน
    threshold_critical  NUMERIC(15,4),               -- เกณฑ์วิกฤต
    status              VARCHAR(20),                 -- สถานะ (OK/WARNING/CRITICAL)
    refreshed_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (kpi_date, kpi_code)
);

-- ---------------------------------------------------------------------------
-- rpt_waterfall_data: ข้อมูลสำหรับ Waterfall Chart
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS rpt_waterfall_data;
CREATE TABLE rpt_waterfall_data (
    waterfall_id        BIGSERIAL    NOT NULL,       -- Surrogate Key
    scenario_code       VARCHAR(20),                 -- รหัส Scenario
    step_order          INTEGER,                     -- ลำดับ Step
    step_label          VARCHAR(100),                -- ชื่อ Step
    step_value          NUMERIC(15,2),               -- มูลค่า Step
    step_type           VARCHAR(20),                 -- ประเภท Step (START/INFLOW/OUTFLOW/END)
    refreshed_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (waterfall_id)
);
