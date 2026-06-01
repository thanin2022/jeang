-- =============================================================================
-- ไฟล์: 99_verify.sql
-- วัตถุประสงค์: ตรวจสอบจำนวนตารางและจำนวน rows หลังสร้างและ Seed ข้อมูล
-- =============================================================================

\echo '============================================================'
\echo 'ตรวจสอบที่ 1: จำนวนตารางทั้งหมดแยกตาม Prefix'
\echo '============================================================'
SELECT
    CASE
        WHEN table_name LIKE 'raw_%' THEN 'raw_'
        WHEN table_name LIKE 'map_%' THEN 'map_'
        WHEN table_name LIKE 'cf_%'  THEN 'cf_'
        WHEN table_name LIKE 'aud_%' THEN 'aud_'
        WHEN table_name LIKE 'rpt_%' THEN 'rpt_'
        ELSE 'other'
    END AS prefix,
    COUNT(*) AS table_count
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
GROUP BY 1
ORDER BY 1;

\echo ''
\echo '============================================================'
\echo 'ตรวจสอบที่ 2: จำนวนตารางรวม (เป้าหมาย: 61 ตาราง)'
\echo '============================================================'
SELECT COUNT(*) AS total_tables
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';

\echo ''
\echo '============================================================'
\echo 'ตรวจสอบที่ 3: จำนวน rows ในแต่ละตาราง'
\echo '============================================================'

SELECT 'raw_kna1'    AS table_name, COUNT(*) AS row_count FROM raw_kna1    UNION ALL
SELECT 'raw_knb1',    COUNT(*) FROM raw_knb1    UNION ALL
SELECT 'raw_knvv',    COUNT(*) FROM raw_knvv    UNION ALL
SELECT 'raw_lfa1',    COUNT(*) FROM raw_lfa1    UNION ALL
SELECT 'raw_lfb1',    COUNT(*) FROM raw_lfb1    UNION ALL
SELECT 'raw_lfm1',    COUNT(*) FROM raw_lfm1    UNION ALL
SELECT 'raw_mara',    COUNT(*) FROM raw_mara    UNION ALL
SELECT 'raw_marc',    COUNT(*) FROM raw_marc    UNION ALL
SELECT 'raw_mbew',    COUNT(*) FROM raw_mbew    UNION ALL
SELECT 'raw_ska1',    COUNT(*) FROM raw_ska1    UNION ALL
SELECT 'raw_skat',    COUNT(*) FROM raw_skat    UNION ALL
SELECT 'raw_t001',    COUNT(*) FROM raw_t001    UNION ALL
SELECT 'raw_t052',    COUNT(*) FROM raw_t052    UNION ALL
SELECT 'raw_tcurr',   COUNT(*) FROM raw_tcurr   UNION ALL
SELECT 'raw_bkpf',    COUNT(*) FROM raw_bkpf    UNION ALL
SELECT 'raw_bseg',    COUNT(*) FROM raw_bseg    UNION ALL
SELECT 'raw_bsid',    COUNT(*) FROM raw_bsid    UNION ALL
SELECT 'raw_bsad',    COUNT(*) FROM raw_bsad    UNION ALL
SELECT 'raw_bsik',    COUNT(*) FROM raw_bsik    UNION ALL
SELECT 'raw_bsak',    COUNT(*) FROM raw_bsak    UNION ALL
SELECT 'raw_febko',   COUNT(*) FROM raw_febko   UNION ALL
SELECT 'raw_febep',   COUNT(*) FROM raw_febep   UNION ALL
SELECT 'raw_vbak',    COUNT(*) FROM raw_vbak    UNION ALL
SELECT 'raw_vbap',    COUNT(*) FROM raw_vbap    UNION ALL
SELECT 'raw_vbep',    COUNT(*) FROM raw_vbep    UNION ALL
SELECT 'raw_vbkd',    COUNT(*) FROM raw_vbkd    UNION ALL
SELECT 'raw_vbrk',    COUNT(*) FROM raw_vbrk    UNION ALL
SELECT 'raw_vbrp',    COUNT(*) FROM raw_vbrp    UNION ALL
SELECT 'raw_ekko',    COUNT(*) FROM raw_ekko    UNION ALL
SELECT 'raw_ekpo',    COUNT(*) FROM raw_ekpo    UNION ALL
SELECT 'raw_eket',    COUNT(*) FROM raw_eket    UNION ALL
SELECT 'raw_eina',    COUNT(*) FROM raw_eina    UNION ALL
SELECT 'raw_eine',    COUNT(*) FROM raw_eine    UNION ALL
SELECT 'raw_plaf',    COUNT(*) FROM raw_plaf    UNION ALL
SELECT 'raw_mdtb',    COUNT(*) FROM raw_mdtb    UNION ALL
SELECT 'raw_resb',    COUNT(*) FROM raw_resb    UNION ALL
SELECT 'raw_aufk',    COUNT(*) FROM raw_aufk    UNION ALL
SELECT 'raw_afko',    COUNT(*) FROM raw_afko    UNION ALL
SELECT 'raw_bpja',    COUNT(*) FROM raw_bpja    UNION ALL
SELECT 'raw_cosp',    COUNT(*) FROM raw_cosp    UNION ALL
SELECT 'raw_vttk',    COUNT(*) FROM raw_vttk    UNION ALL
SELECT 'raw_vfkk',    COUNT(*) FROM raw_vfkk    UNION ALL
SELECT 'raw_keko',    COUNT(*) FROM raw_keko    UNION ALL
SELECT 'raw_keph',    COUNT(*) FROM raw_keph    UNION ALL
SELECT 'map_gl_cashflow_category', COUNT(*) FROM map_gl_cashflow_category UNION ALL
SELECT 'map_cf_group',             COUNT(*) FROM map_cf_group             UNION ALL
SELECT 'map_payment_term_rule',    COUNT(*) FROM map_payment_term_rule    UNION ALL
SELECT 'map_company_config',       COUNT(*) FROM map_company_config       UNION ALL
SELECT 'cf_cashflow_actual',       COUNT(*) FROM cf_cashflow_actual       UNION ALL
SELECT 'cf_cashflow_forecast',     COUNT(*) FROM cf_cashflow_forecast     UNION ALL
SELECT 'cf_cashflow_scenario',     COUNT(*) FROM cf_cashflow_scenario     UNION ALL
SELECT 'cf_forecast_override',     COUNT(*) FROM cf_forecast_override     UNION ALL
SELECT 'aud_etl_run_log',          COUNT(*) FROM aud_etl_run_log          UNION ALL
SELECT 'aud_reconciliation_result',COUNT(*) FROM aud_reconciliation_result UNION ALL
SELECT 'aud_user_activity',        COUNT(*) FROM aud_user_activity        UNION ALL
SELECT 'aud_mapping_change_log',   COUNT(*) FROM aud_mapping_change_log   UNION ALL
SELECT 'aud_unmapped_gl_log',      COUNT(*) FROM aud_unmapped_gl_log      UNION ALL
SELECT 'rpt_dashboard_summary',    COUNT(*) FROM rpt_dashboard_summary    UNION ALL
SELECT 'rpt_monthly_matrix',       COUNT(*) FROM rpt_monthly_matrix       UNION ALL
SELECT 'rpt_liquidity_kpi',        COUNT(*) FROM rpt_liquidity_kpi        UNION ALL
SELECT 'rpt_waterfall_data',       COUNT(*) FROM rpt_waterfall_data
ORDER BY 1;

\echo ''
\echo '============================================================'
\echo 'ตรวจสอบที่ 4: Cashflow Actual แยกตาม cf_group'
\echo '============================================================'
SELECT
    COALESCE(cf_group, '(ยังไม่ได้ Map)') AS cf_group,
    direction,
    COUNT(*)                               AS row_count,
    ROUND(SUM(amount_local) / 1000000, 2)  AS total_mb_thb
FROM cf_cashflow_actual
GROUP BY cf_group, direction
ORDER BY cf_group, direction;
