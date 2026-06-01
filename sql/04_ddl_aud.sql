-- =============================================================================
-- ไฟล์: 04_ddl_aud.sql
-- วัตถุประสงค์: สร้างตาราง aud_ จำนวน 5 ตาราง — Audit Trail & Reconciliation
-- =============================================================================

-- ---------------------------------------------------------------------------
-- aud_etl_run_log: บันทึกการรัน ETL แต่ละครั้ง
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS aud_etl_run_log;
CREATE TABLE aud_etl_run_log (
    run_id          VARCHAR(36)  NOT NULL,           -- UUID ของ ETL Run
    source_table    VARCHAR(50),                     -- ตาราง Source
    target_table    VARCHAR(50),                     -- ตาราง Target
    run_type        VARCHAR(20),                     -- ประเภท Run (FULL/INCR/ROLLING)
    run_started_at  TIMESTAMP,                       -- เวลาเริ่มต้น
    run_ended_at    TIMESTAMP,                       -- เวลาสิ้นสุด
    rows_extracted  INTEGER,                         -- จำนวน rows ที่ดึงได้
    rows_loaded     INTEGER,                         -- จำนวน rows ที่โหลดสำเร็จ
    rows_rejected   INTEGER,                         -- จำนวน rows ที่ถูก reject
    status          VARCHAR(20),                     -- สถานะ (SUCCESS/FAILED/PARTIAL)
    error_message   TEXT,                            -- ข้อความ Error (ถ้ามี)
    from_date       DATE,                            -- ช่วงวันที่เริ่มต้นของข้อมูล
    to_date         DATE,                            -- ช่วงวันที่สิ้นสุดของข้อมูล
    PRIMARY KEY (run_id)
);

-- ---------------------------------------------------------------------------
-- aud_reconciliation_result: ผลการ Reconcile ระหว่าง Layer
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS aud_reconciliation_result;
CREATE TABLE aud_reconciliation_result (
    recon_id        BIGSERIAL    NOT NULL,           -- Surrogate Key
    recon_layer     VARCHAR(20),                     -- Layer ที่ Reconcile (L1_RAW_to_STG / L2_STG_to_CF)
    recon_date      DATE,                            -- วันที่ Reconcile
    source_table    VARCHAR(50),                     -- ตาราง Source
    target_table    VARCHAR(50),                     -- ตาราง Target
    source_count    INTEGER,                         -- จำนวน rows ใน Source
    target_count    INTEGER,                         -- จำนวน rows ใน Target
    source_sum      NUMERIC(18,2),                   -- ยอดรวมใน Source
    target_sum      NUMERIC(18,2),                   -- ยอดรวมใน Target
    variance_count  INTEGER,                         -- ความแตกต่างด้านจำนวน
    variance_amount NUMERIC(18,2),                   -- ความแตกต่างด้านยอดเงิน
    status          VARCHAR(20),                     -- ผลการ Reconcile (MATCH/VARIANCE/CRITICAL)
    run_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (recon_id)
);

-- ---------------------------------------------------------------------------
-- aud_user_activity: บันทึกกิจกรรมของผู้ใช้งาน
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS aud_user_activity;
CREATE TABLE aud_user_activity (
    activity_id     BIGSERIAL    NOT NULL,           -- Surrogate Key
    user_id         VARCHAR(50),                     -- รหัสผู้ใช้
    user_name       VARCHAR(100),                    -- ชื่อผู้ใช้
    action_type     VARCHAR(30),                     -- ประเภทการกระทำ (LOGIN/VIEW/EXPORT/OVERRIDE ฯลฯ)
    entity_type     VARCHAR(30),                     -- ประเภท Entity ที่กระทำ
    entity_id       VARCHAR(50),                     -- รหัส Entity
    old_value       TEXT,                            -- ค่าเดิม (ก่อนเปลี่ยน)
    new_value       TEXT,                            -- ค่าใหม่ (หลังเปลี่ยน)
    ip_address      VARCHAR(45),                     -- IP Address (รองรับ IPv6)
    activity_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (activity_id)
);

-- ---------------------------------------------------------------------------
-- aud_mapping_change_log: บันทึกการเปลี่ยนแปลง Mapping Rules
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS aud_mapping_change_log;
CREATE TABLE aud_mapping_change_log (
    change_id       BIGSERIAL    NOT NULL,           -- Surrogate Key
    mapping_table   VARCHAR(50),                     -- ตาราง Mapping ที่เปลี่ยน
    mapping_key     VARCHAR(100),                    -- Key ที่เปลี่ยน
    change_type     VARCHAR(20),                     -- ประเภทการเปลี่ยน (INSERT/UPDATE/DELETE)
    old_value       TEXT,                            -- ค่าเดิม
    new_value       TEXT,                            -- ค่าใหม่
    changed_by      VARCHAR(50),                     -- ผู้เปลี่ยน
    changed_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    approved_by     VARCHAR(50),                     -- ผู้อนุมัติ
    approved_at     TIMESTAMP,                       -- วันที่อนุมัติ
    PRIMARY KEY (change_id)
);

-- ---------------------------------------------------------------------------
-- aud_unmapped_gl_log: บันทึก GL Account ที่ยังไม่ได้ Map
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS aud_unmapped_gl_log;
CREATE TABLE aud_unmapped_gl_log (
    log_id          BIGSERIAL    NOT NULL,           -- Surrogate Key
    gl_account      VARCHAR(10),                     -- รหัส GL Account ที่ยังไม่ได้ Map
    company_code    VARCHAR(4),                      -- รหัส Company Code
    first_seen      DATE,                            -- ครั้งแรกที่พบ
    last_seen       DATE,                            -- ครั้งล่าสุดที่พบ
    occurrence_count INTEGER,                        -- จำนวนครั้งที่พบ
    total_amount    NUMERIC(18,2),                   -- ยอดรวม
    resolved        BOOLEAN DEFAULT FALSE,           -- แก้ไขแล้วหรือยัง
    resolved_at     TIMESTAMP,                       -- วันที่แก้ไข
    resolved_by     VARCHAR(50),                     -- ผู้แก้ไข
    PRIMARY KEY (log_id)
);
