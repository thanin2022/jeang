-- =============================================================================
-- ไฟล์: 06_indexes.sql
-- วัตถุประสงค์: สร้าง Secondary Indexes สำหรับ Query Performance
-- ใช้ CREATE INDEX IF NOT EXISTS เพื่อให้ idempotent
-- =============================================================================

-- ---------------------------------------------------------------------------
-- FI Document Indexes — ใช้บ่อยมากใน Cashflow queries
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_bkpf_budat ON raw_bkpf (budat);
CREATE INDEX IF NOT EXISTS idx_bkpf_blart ON raw_bkpf (blart);

CREATE INDEX IF NOT EXISTS idx_bseg_hkont ON raw_bseg (hkont);
CREATE INDEX IF NOT EXISTS idx_bseg_kunnr ON raw_bseg (kunnr) WHERE kunnr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bseg_lifnr ON raw_bseg (lifnr) WHERE lifnr IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bseg_budat ON raw_bseg (bukrs, gjahr);

-- ---------------------------------------------------------------------------
-- AR/AP Open Items — สำหรับ Aging Report และ Cash Forecast
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_bsid_zfbdt ON raw_bsid (zfbdt);
CREATE INDEX IF NOT EXISTS idx_bsid_kunnr ON raw_bsid (kunnr);

CREATE INDEX IF NOT EXISTS idx_bsik_zfbdt ON raw_bsik (zfbdt);
CREATE INDEX IF NOT EXISTS idx_bsik_lifnr ON raw_bsik (lifnr);

-- ---------------------------------------------------------------------------
-- Sales Order Indexes — สำหรับ Revenue Forecast
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_vbep_edatu ON raw_vbep (edatu);
CREATE INDEX IF NOT EXISTS idx_vbap_vbeln ON raw_vbap (vbeln);
CREATE INDEX IF NOT EXISTS idx_vbak_kunnr ON raw_vbak (kunnr);
CREATE INDEX IF NOT EXISTS idx_vbak_erdat ON raw_vbak (erdat);

-- ---------------------------------------------------------------------------
-- Purchase Order Indexes — สำหรับ Payables Forecast
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_eket_eindt ON raw_eket (eindt);
CREATE INDEX IF NOT EXISTS idx_ekpo_ebeln ON raw_ekpo (ebeln);
CREATE INDEX IF NOT EXISTS idx_ekko_lifnr ON raw_ekko (lifnr);

-- ---------------------------------------------------------------------------
-- Bank Statement Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_febep_budat ON raw_febep (budat);
CREATE INDEX IF NOT EXISTS idx_febko_budat ON raw_febko (budat);

-- ---------------------------------------------------------------------------
-- Cashflow Canonical Model Indexes — สำคัญที่สุดสำหรับ Dashboard
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_cf_actual_date ON cf_cashflow_actual (cashflow_date);
CREATE INDEX IF NOT EXISTS idx_cf_actual_company ON cf_cashflow_actual (company_code, cashflow_date);
CREATE INDEX IF NOT EXISTS idx_cf_actual_category ON cf_cashflow_actual (cf_category);
CREATE INDEX IF NOT EXISTS idx_cf_actual_group ON cf_cashflow_actual (cf_group, cashflow_date);

CREATE INDEX IF NOT EXISTS idx_cf_forecast_date ON cf_cashflow_forecast (forecast_date);
CREATE INDEX IF NOT EXISTS idx_cf_forecast_scenario ON cf_cashflow_forecast (scenario_code, forecast_date);
CREATE INDEX IF NOT EXISTS idx_cf_forecast_source ON cf_cashflow_forecast (source_type);

-- ---------------------------------------------------------------------------
-- Audit Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_etl_run_status ON aud_etl_run_log (status, run_started_at);
CREATE INDEX IF NOT EXISTS idx_unmapped_gl ON aud_unmapped_gl_log (gl_account, resolved);
