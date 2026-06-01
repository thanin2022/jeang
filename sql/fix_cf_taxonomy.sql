-- =============================================================================
-- fix_cf_taxonomy.sql
-- Replace OPERATING/INVESTING/FINANCING with CFOI*/CFOO* taxonomy
-- so that NestJS getByGlGroup (LIKE 'CFO%') returns data.
--
-- map_cf_group actual columns:
--   cf_group (PK), cf_group_name_en, cf_group_name_th, display_order, color_hex
-- map_gl_cashflow_category direction values: 'INFLOW' / 'OUTFLOW'
-- cf_category exact values (from data):
--   INFLOW:  'Customer Collections','Loan Drawdown','Capital Injection','Asset Disposal'
--   OUTFLOW: 'Vendor Payments','Loan Repayment','Dividend Payment','Salary & Wages',
--            'Utility & Overhead','Asset Purchase','Investment Purchase','Tax Payments',
--            'Customer Collections' (1 unusual row)
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Step 1: Backup current map_gl_cashflow_category
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS _backup_map_gl_cashflow_category;
CREATE TABLE _backup_map_gl_cashflow_category AS
SELECT * FROM map_gl_cashflow_category;

-- ---------------------------------------------------------------------------
-- Step 2: Insert new CFO* entries into map_cf_group (ON CONFLICT = idempotent)
-- ---------------------------------------------------------------------------
INSERT INTO map_cf_group
    (cf_group, cf_group_name_en,        cf_group_name_th,                display_order, color_hex)
VALUES
    ('CFOI1', 'AR Collections',         'รับเงินจา���ลูกค้า',              10, '#1976D2'),
    ('CFOI2', 'Loan Drawdown',           'รับเงินกู้',                    20, '#0097A7'),
    ('CFOI3', 'Capital & Other Inflow',  'รับเงินทุนและรายรับอื่น',       30, '#00796B'),
    ('CFOO1', 'Vendor Payments',         'จ่���ยเงินเจ้าหนี้',             110, '#E53935'),
    ('CFOO2', 'Loan & Dividend Out',     'จ่ายเงินกู้และเงินปันผล',      120, '#8E24AA'),
    ('CFOO3', 'Salary & Wages',          'เงินเดือนและค่าจ้าง',          130, '#F57C00'),
    ('CFOO4', 'Utility & CapEx',         'ค่าใช้จ่ายดำเนินงานและส���นทรัพย์', 140, '#FBC02D'),
    ('CFOO5', 'Tax Payments',            'ภาษีและค่าธรรมเนียม',          150, '#6D4C41')
ON CONFLICT (cf_group) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Step 3: UPDATE map_gl_cashflow_category — INFLOW rows
-- ---------------------------------------------------------------------------
-- Customer Collections (15 rows) → CFOI1
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOI1'
WHERE direction = 'INFLOW' AND cf_category = 'Customer Collections';

-- Loan Drawdown (2 rows) → CFOI2
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOI2'
WHERE direction = 'INFLOW' AND cf_category = 'Loan Drawdown';

-- Capital Injection (1 row) → CFOI3
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOI3'
WHERE direction = 'INFLOW' AND cf_category = 'Capital Injection';

-- Asset Disposal (2 rows — INVESTING inflow proxy) → CFOI3
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOI3'
WHERE direction = 'INFLOW' AND cf_category = 'Asset Disposal';

-- Catch-all: any leftover INFLOW that didn't match above → CFOI1
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOI1'
WHERE direction = 'INFLOW' AND cf_group NOT LIKE 'CFO%';

-- ---------------------------------------------------------------------------
-- Step 4: UPDATE map_gl_cashflow_category — OUTFLOW rows
-- ---------------------------------------------------------------------------
-- Vendor Payments (11 rows) → CFOO1
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO1'
WHERE direction = 'OUTFLOW' AND cf_category = 'Vendor Payments';

-- Loan Repayment (3) + Dividend Payment (2) → CFOO2
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO2'
WHERE direction = 'OUTFLOW' AND cf_category IN ('Loan Repayment', 'Dividend Payment');

-- Salary & Wages (6 rows) → CFOO3
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO3'
WHERE direction = 'OUTFLOW' AND cf_category = 'Salary & Wages';

-- Utility & Overhead (19) + Asset Purchase (5) + Investment Purchase (2) → CFOO4
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO4'
WHERE direction = 'OUTFLOW'
  AND cf_category IN ('Utility & Overhead', 'Asset Purchase', 'Investment Purchase');

-- Tax Payments (5 rows) → CFOO5
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO5'
WHERE direction = 'OUTFLOW' AND cf_category = 'Tax Payments';

-- Customer Collections as OUTFLOW (1 unusual row) → CFOO1 proxy
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO1'
WHERE direction = 'OUTFLOW' AND cf_category = 'Customer Collections';

-- Catch-all: any leftover OUTFLOW → CFOO1
UPDATE map_gl_cashflow_category
SET cf_group = 'CFOO1'
WHERE direction = 'OUTFLOW' AND cf_group NOT LIKE 'CFO%';

-- ---------------------------------------------------------------------------
-- Step 5: Report
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    v_cfoi1 INT; v_cfoi2 INT; v_cfoi3 INT;
    v_cfoo1 INT; v_cfoo2 INT; v_cfoo3 INT; v_cfoo4 INT; v_cfoo5 INT;
    v_remaining INT; v_total INT;
BEGIN
    SELECT COUNT(*) INTO v_cfoi1 FROM map_gl_cashflow_category WHERE cf_group = 'CFOI1';
    SELECT COUNT(*) INTO v_cfoi2 FROM map_gl_cashflow_category WHERE cf_group = 'CFOI2';
    SELECT COUNT(*) INTO v_cfoi3 FROM map_gl_cashflow_category WHERE cf_group = 'CFOI3';
    SELECT COUNT(*) INTO v_cfoo1 FROM map_gl_cashflow_category WHERE cf_group = 'CFOO1';
    SELECT COUNT(*) INTO v_cfoo2 FROM map_gl_cashflow_category WHERE cf_group = 'CFOO2';
    SELECT COUNT(*) INTO v_cfoo3 FROM map_gl_cashflow_category WHERE cf_group = 'CFOO3';
    SELECT COUNT(*) INTO v_cfoo4 FROM map_gl_cashflow_category WHERE cf_group = 'CFOO4';
    SELECT COUNT(*) INTO v_cfoo5 FROM map_gl_cashflow_category WHERE cf_group = 'CFOO5';
    SELECT COUNT(*) INTO v_remaining
      FROM map_gl_cashflow_category WHERE cf_group NOT LIKE 'CFO%';
    v_total := v_cfoi1+v_cfoi2+v_cfoi3+v_cfoo1+v_cfoo2+v_cfoo3+v_cfoo4+v_cfoo5+v_remaining;

    RAISE NOTICE '--- map_gl_cashflow_category after patch ---';
    RAISE NOTICE 'CFOI1 (AR Collections):          % rows', v_cfoi1;
    RAISE NOTICE 'CFOI2 (Loan Drawdown):            % rows', v_cfoi2;
    RAISE NOTICE 'CFOI3 (Capital & Other Inflow):   % rows', v_cfoi3;
    RAISE NOTICE 'CFOO1 (Vendor Payments):          % rows', v_cfoo1;
    RAISE NOTICE 'CFOO2 (Loan & Dividend Out):      % rows', v_cfoo2;
    RAISE NOTICE 'CFOO3 (Salary & Wages):           % rows', v_cfoo3;
    RAISE NOTICE 'CFOO4 (Utility & CapEx):          % rows', v_cfoo4;
    RAISE NOTICE 'CFOO5 (Tax Payments):             % rows', v_cfoo5;
    RAISE NOTICE 'Remaining non-CFO rows (MUST=0):  % rows', v_remaining;
    RAISE NOTICE 'Total:                            % rows', v_total;
END $$;

COMMIT;
