-- =============================================================================
-- ไฟล์: 01_ddl_raw.sql
-- วัตถุประสงค์: สร้างตาราง raw_ ทั้งหมด 44 ตาราง ที่เป็นสำเนาจาก SAP ECC
-- หมายเหตุ: ใช้ DROP TABLE IF EXISTS เพื่อให้รันซ้ำได้ (idempotent)
-- Production target: MSSQL 2014 — หลีกเลี่ยง PostgreSQL-only features ใน DDL
-- =============================================================================

-- =============================================================================
-- กลุ่ม A: Master Data (14 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_kna1: ข้อมูลหลักลูกค้า (Customer Master — General)
-- SAP Table: KNA1 | มี ~400 fields ใน SAP จริง ดึงเฉพาะที่จำเป็นสำหรับ Cashflow
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_kna1;
CREATE TABLE raw_kna1 (
    kunnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสลูกค้า
    name1       VARCHAR(35),                          -- SAP: CHAR(35) ชื่อลูกค้า
    name2       VARCHAR(35),                          -- SAP: CHAR(35) ชื่อลูกค้า บรรทัด 2
    ort01       VARCHAR(35),                          -- SAP: CHAR(35) เมือง/จังหวัด
    pstlz       VARCHAR(10),                          -- SAP: CHAR(10) รหัสไปรษณีย์
    land1       VARCHAR(3),                           -- SAP: CHAR(3) รหัสประเทศ
    stras       VARCHAR(35),                          -- SAP: CHAR(35) ที่อยู่/ถนน
    telf1       VARCHAR(16),                          -- SAP: CHAR(16) เบอร์โทรศัพท์
    spras       CHAR(1),                              -- SAP: LANG(1) รหัสภาษา
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง record
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง record
    loevm       CHAR(1),                              -- SAP: CHAR(1) flag ลบ (' '=ปกติ, 'X'=ถูกลบ)
    -- Audit columns (บังคับทุกตาราง raw_)
    etl_run_id      VARCHAR(36),                      -- UUID ของ ETL run ที่โหลด row นี้
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kunnr)
);

-- ---------------------------------------------------------------------------
-- raw_knb1: ข้อมูลลูกค้าระดับ Company Code
-- SAP Table: KNB1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_knb1;
CREATE TABLE raw_knb1 (
    kunnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสลูกค้า
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) รหัส Company Code
    akont       VARCHAR(10),                          -- SAP: CHAR(10) GL Reconciliation Account
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระเงิน
    zwels       VARCHAR(10),                          -- SAP: CHAR(10) วิธีการชำระเงิน
    mahnv       VARCHAR(4),                           -- SAP: CHAR(4) Dunning procedure
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kunnr, bukrs)
);

-- ---------------------------------------------------------------------------
-- raw_knvv: ข้อมูลลูกค้าระดับ Sales Area
-- SAP Table: KNVV
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_knvv;
CREATE TABLE raw_knvv (
    kunnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสลูกค้า
    vkorg       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Sales Organization
    vtweg       VARCHAR(2)   NOT NULL,               -- SAP: CHAR(2) Distribution Channel
    spart       VARCHAR(2)   NOT NULL,               -- SAP: CHAR(2) Division
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระเงิน
    kdgrp       VARCHAR(2),                           -- SAP: CHAR(2) Customer Group
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    bzirk       VARCHAR(6),                           -- SAP: CHAR(6) Sales District
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kunnr, vkorg, vtweg, spart)
);

-- ---------------------------------------------------------------------------
-- raw_lfa1: ข้อมูลหลัก Vendor (Vendor Master — General)
-- SAP Table: LFA1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_lfa1;
CREATE TABLE raw_lfa1 (
    lifnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัส Vendor
    name1       VARCHAR(35),                          -- SAP: CHAR(35) ชื่อ Vendor
    name2       VARCHAR(35),                          -- SAP: CHAR(35) ชื่อ Vendor บรรทัด 2
    ort01       VARCHAR(35),                          -- SAP: CHAR(35) เมือง/จังหวัด
    pstlz       VARCHAR(10),                          -- SAP: CHAR(10) รหัสไปรษณีย์
    land1       VARCHAR(3),                           -- SAP: CHAR(3) รหัสประเทศ
    stras       VARCHAR(35),                          -- SAP: CHAR(35) ที่อยู่/ถนน
    telf1       VARCHAR(16),                          -- SAP: CHAR(16) เบอร์โทรศัพท์
    spras       CHAR(1),                              -- SAP: LANG(1) รหัสภาษา
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    loevm       CHAR(1),                              -- SAP: CHAR(1) flag ลบ
    stcd1       VARCHAR(16),                          -- SAP: CHAR(16) เลขประจำตัวผู้เสียภาษี 1
    stcd3       VARCHAR(18),                          -- SAP: CHAR(18) เลขประจำตัวผู้เสียภาษี 3
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (lifnr)
);

-- ---------------------------------------------------------------------------
-- raw_lfb1: ข้อมูล Vendor ระดับ Company Code
-- SAP Table: LFB1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_lfb1;
CREATE TABLE raw_lfb1 (
    lifnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัส Vendor
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) รหัส Company Code
    akont       VARCHAR(10),                          -- SAP: CHAR(10) GL Reconciliation Account
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระเงิน
    zwels       VARCHAR(10),                          -- SAP: CHAR(10) วิธีการชำระเงิน
    reprf       CHAR(1),                              -- SAP: CHAR(1) ตรวจสอบใบแจ้งหนี้ซ้ำ
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (lifnr, bukrs)
);

-- ---------------------------------------------------------------------------
-- raw_lfm1: ข้อมูล Vendor ระดับ Purchasing Organization
-- SAP Table: LFM1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_lfm1;
CREATE TABLE raw_lfm1 (
    lifnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัส Vendor
    ekorg       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Purchasing Organization
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระเงิน
    inco1       VARCHAR(3),                           -- SAP: CHAR(3) Incoterms ส่วนที่ 1
    inco2       VARCHAR(28),                          -- SAP: CHAR(28) Incoterms ส่วนที่ 2
    webre       CHAR(1),                              -- SAP: CHAR(1) GR-based invoice verification
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (lifnr, ekorg)
);

-- ---------------------------------------------------------------------------
-- raw_mara: ข้อมูลหลักวัสดุ (Material Master — General)
-- SAP Table: MARA | SAP ตารางจริงมี ~700 fields ดึงเฉพาะที่จำเป็นสำหรับ Cashflow analysis
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_mara;
CREATE TABLE raw_mara (
    matnr       VARCHAR(18)  NOT NULL,               -- SAP: CHAR(18) รหัสวัสดุ
    ersda       DATE,                                 -- SAP: DATS วันที่สร้าง
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    mtart       VARCHAR(4),                           -- SAP: CHAR(4) ประเภทวัสดุ (ROH/HALB/FERT/HAWA)
    matkl       VARCHAR(9),                           -- SAP: CHAR(9) Material Group
    meins       VARCHAR(3),                           -- SAP: UNIT(3) หน่วยฐาน
    spart       VARCHAR(2),                           -- SAP: CHAR(2) Division
    brgew       NUMERIC(13,3),                        -- SAP: QUAN(13,3) น้ำหนักรวม
    ntgew       NUMERIC(13,3),                        -- SAP: QUAN(13,3) น้ำหนักสุทธิ
    gewei       VARCHAR(3),                           -- SAP: UNIT(3) หน่วยน้ำหนัก
    loevm       CHAR(1),                              -- SAP: CHAR(1) flag ลบ
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (matnr)
);

-- ---------------------------------------------------------------------------
-- raw_marc: ข้อมูลวัสดุระดับ Plant
-- SAP Table: MARC
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_marc;
CREATE TABLE raw_marc (
    matnr       VARCHAR(18)  NOT NULL,               -- SAP: CHAR(18) รหัสวัสดุ
    werks       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) รหัส Plant
    dispo       VARCHAR(3),                           -- SAP: CHAR(3) MRP Controller
    beskz       CHAR(1),                              -- SAP: CHAR(1) ประเภทการจัดซื้อ (E=ผลิตเอง, F=จัดซื้อ)
    dzeit       INTEGER,                              -- SAP: INT4 ระยะเวลาผลิตภายใน (วัน)
    webaz       INTEGER,                              -- SAP: INT4 ระยะเวลารับสินค้า (วัน)
    plifz       INTEGER,                              -- SAP: INT4 Planned delivery time (วัน)
    minbe       NUMERIC(13,3),                        -- SAP: QUAN(13,3) จุด Reorder
    mabst       NUMERIC(13,3),                        -- SAP: QUAN(13,3) สต็อกสูงสุด
    mtvfp       VARCHAR(2),                           -- SAP: CHAR(2) Availability check group
    ekgrp       VARCHAR(3),                           -- SAP: CHAR(3) Purchasing Group
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (matnr, werks)
);

-- ---------------------------------------------------------------------------
-- raw_mbew: การประเมินมูลค่าวัสดุ (Material Valuation)
-- SAP Table: MBEW
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_mbew;
CREATE TABLE raw_mbew (
    matnr       VARCHAR(18)  NOT NULL,               -- SAP: CHAR(18) รหัสวัสดุ
    bwkey       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Valuation Area (= Plant)
    bwtar       VARCHAR(10)  NOT NULL DEFAULT '',    -- SAP: CHAR(10) Valuation Type (ว่างสำหรับ standard)
    lbkum       NUMERIC(13,3),                        -- SAP: QUAN(13,3) จำนวนสต็อกรวม
    salk3       NUMERIC(13,2),                        -- SAP: CURR(13,2) มูลค่าสต็อกรวม
    verpr       NUMERIC(11,2),                        -- SAP: DEC(11,2) Moving Average Price
    stprs       NUMERIC(11,2),                        -- SAP: DEC(11,2) Standard Price
    peinh       NUMERIC(5,0),                         -- SAP: DEC(5,0) Price Unit
    vprsv       CHAR(1),                              -- SAP: CHAR(1) Price Control (S=standard, V=moving avg)
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (matnr, bwkey, bwtar)
);

-- ---------------------------------------------------------------------------
-- raw_ska1: ผังบัญชี GL (GL Chart of Accounts)
-- SAP Table: SKA1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_ska1;
CREATE TABLE raw_ska1 (
    ktopl       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Chart of Accounts
    saknr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสบัญชี GL
    xbilk       CHAR(1),                              -- SAP: CHAR(1) เป็น Balance Sheet account หรือไม่
    gvtyp       VARCHAR(2),                           -- SAP: CHAR(2) P&L Statement Type
    ktoks       VARCHAR(4),                           -- SAP: CHAR(4) Account Group
    muster      VARCHAR(10),                          -- SAP: CHAR(10) Sample Account
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (ktopl, saknr)
);

-- ---------------------------------------------------------------------------
-- raw_skat: คำอธิบายบัญชี GL (GL Account Descriptions)
-- SAP Table: SKAT
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_skat;
CREATE TABLE raw_skat (
    spras       CHAR(1)      NOT NULL,               -- SAP: LANG(1) รหัสภาษา
    ktopl       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Chart of Accounts
    saknr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสบัญชี GL
    txt20       VARCHAR(20),                          -- SAP: CHAR(20) ชื่อสั้น
    txt50       VARCHAR(50),                          -- SAP: CHAR(50) ชื่อยาว
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (spras, ktopl, saknr)
);

-- ---------------------------------------------------------------------------
-- raw_t001: การตั้งค่า Company Code
-- SAP Table: T001
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_t001;
CREATE TABLE raw_t001 (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) รหัส Company Code
    butxt       VARCHAR(25),                          -- SAP: CHAR(25) ชื่อบริษัท
    ort01       VARCHAR(25),                          -- SAP: CHAR(25) เมืองที่ตั้ง
    land1       VARCHAR(3),                           -- SAP: CHAR(3) รหัสประเทศ
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินหลัก
    ktopl       VARCHAR(4),                           -- SAP: CHAR(4) Chart of Accounts
    periv       VARCHAR(2),                           -- SAP: CHAR(2) Fiscal Year Variant
    kkber       VARCHAR(4),                           -- SAP: CHAR(4) Credit Control Area
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs)
);

-- ---------------------------------------------------------------------------
-- raw_t052: เงื่อนไขการชำระเงิน (Payment Terms)
-- SAP Table: T052
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_t052;
CREATE TABLE raw_t052 (
    zterm       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) รหัสเงื่อนไขการชำระ
    ztagg       INTEGER,                              -- SAP: INT4 วันคำนวณ Base Date
    ztag1       INTEGER,                              -- SAP: INT4 วันรับส่วนลดเงินสด 1
    zprz1       NUMERIC(5,3),                         -- SAP: DEC(5,3) % ส่วนลดเงินสด 1
    ztag2       INTEGER,                              -- SAP: INT4 วันรับส่วนลดเงินสด 2
    zprz2       NUMERIC(5,3),                         -- SAP: DEC(5,3) % ส่วนลดเงินสด 2
    ztag3       INTEGER,                              -- SAP: INT4 วันครบกำหนดชำระ (Net due days)
    kalsm       VARCHAR(6),                           -- SAP: CHAR(6) Calendar
    xspab       CHAR(1),                              -- SAP: CHAR(1) Block indicator
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (zterm)
);

-- ---------------------------------------------------------------------------
-- raw_tcurr: อัตราแลกเปลี่ยน (Exchange Rates)
-- SAP Table: TCURR
-- หมายเหตุ: gdatu เป็น INVERTED date ใน SAP (99999999 - YYYYMMDD) เก็บเป็น VARCHAR
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_tcurr;
CREATE TABLE raw_tcurr (
    kurst       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) ประเภทอัตราแลกเปลี่ยน (M=avg, B=bank buy, G=bank sell)
    fcurr       VARCHAR(5)   NOT NULL,               -- SAP: CUKY(5) สกุลเงินต้นทาง
    tcurr       VARCHAR(5)   NOT NULL,               -- SAP: CUKY(5) สกุลเงินปลายทาง
    gdatu       VARCHAR(8)   NOT NULL,               -- SAP: DATS(8) วันที่มีผล (INVERTED format ใน SAP)
    ukurs       NUMERIC(9,5),                         -- SAP: DEC(9,5) อัตราแลกเปลี่ยน
    ffact       NUMERIC(9,0),                         -- SAP: DEC(9,0) ตัวคูณสกุลเงินต้นทาง
    tfact       NUMERIC(9,0),                         -- SAP: DEC(9,0) ตัวคูณสกุลเงินปลายทาง
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kurst, fcurr, tcurr, gdatu)
);

-- =============================================================================
-- กลุ่ม B: FI Actual (8 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_bkpf: ส่วนหัวเอกสาร FI (FI Document Header)
-- SAP Table: BKPF — ตารางสำคัญที่สุดใน FI
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bkpf;
CREATE TABLE raw_bkpf (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร FI
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี (Fiscal Year)
    blart       VARCHAR(2),                           -- SAP: CHAR(2) ประเภทเอกสาร (SA/KR/KZ/DR/DZ/ZP ฯลฯ)
    bldat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    monat       INTEGER,                              -- SAP: NUMC(2) งวดบัญชี (Period)
    cpudt       DATE,                                 -- SAP: DATS วันที่บันทึก
    cputm       TIME,                                 -- SAP: TIMS เวลาที่บันทึก
    usnam       VARCHAR(12),                          -- SAP: CHAR(12) User ID ที่บันทึก
    tcode       VARCHAR(20),                          -- SAP: CHAR(20) Transaction Code
    xblnr       VARCHAR(16),                          -- SAP: CHAR(16) Reference Document Number
    bktxt       VARCHAR(25),                          -- SAP: CHAR(25) Header Text
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    kursf       NUMERIC(9,5),                         -- SAP: DEC(9,5) อัตราแลกเปลี่ยน
    bstat       CHAR(1),                              -- SAP: CHAR(1) สถานะ (' '=ปกติ, 'V'=parked, 'X'=reverse)
    stblg       VARCHAR(10),                          -- SAP: CHAR(10) เลขที่เอกสารกลับรายการ
    awtyp       VARCHAR(5),                           -- SAP: CHAR(5) Reference Process (BKPF/VBRK/MKPF ฯลฯ)
    awkey       VARCHAR(20),                          -- SAP: CHAR(20) Reference Key
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, belnr, gjahr)
);

-- ---------------------------------------------------------------------------
-- raw_bseg: รายการบรรทัด FI (FI Document Line Items)
-- SAP Table: BSEG | SAP ตารางจริงมี 350+ fields ดึงเฉพาะที่จำเป็นสำหรับ Cashflow analysis
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bseg;
CREATE TABLE raw_bseg (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร FI
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี
    buzei       INTEGER      NOT NULL,               -- SAP: NUMC(3) เลขที่บรรทัด
    bschl       VARCHAR(2),                           -- SAP: CHAR(2) Posting Key (40=GL Dr, 50=GL Cr, 01/11=Cust ฯลฯ)
    koart       CHAR(1),                              -- SAP: CHAR(1) Account Type (S=GL, D=Cust, K=Vend, M=Mat, A=Asset)
    umskz       CHAR(1),                              -- SAP: CHAR(1) Special GL Indicator
    shkzg       CHAR(1),                              -- SAP: CHAR(1) Debit/Credit (S=Soll/Debit, H=Haben/Credit)
    hkont       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    kunnr       VARCHAR(10),                          -- SAP: CHAR(10) รหัสลูกค้า
    lifnr       VARCHAR(10),                          -- SAP: CHAR(10) รหัส Vendor
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    dmbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเงินท้องถิ่น)
    wrbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเงินเอกสาร)
    pswbt       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเงินคู่ขนาน)
    zuonr       VARCHAR(18),                          -- SAP: CHAR(18) Assignment
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    zfbdt       DATE,                                 -- SAP: DATS วันที่ฐาน (สำหรับคำนวณวันครบกำหนด)
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระเงิน
    zbd1t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลดเงินสด 1
    zbd2t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลดเงินสด 2
    zbd3t       INTEGER,                              -- SAP: DEC(3,0) วันครบกำหนดชำระ
    augdt       DATE,                                 -- SAP: DATS วันที่ชำระ/ปิด
    augbl       VARCHAR(10),                          -- SAP: CHAR(10) เลขที่เอกสารที่ใช้ปิด
    gjahr_clear INTEGER,                              -- SAP: NUMC(4) ปีบัญชีของเอกสารปิด
    hbkid       VARCHAR(5),                           -- SAP: CHAR(5) House Bank ID
    kostl       VARCHAR(10),                          -- SAP: CHAR(10) Cost Center
    prctr       VARCHAR(10),                          -- SAP: CHAR(10) Profit Center
    aufnr       VARCHAR(12),                          -- SAP: CHAR(12) Internal Order Number
    anln1       VARCHAR(12),                          -- SAP: CHAR(12) Asset Number
    valut       DATE,                                 -- SAP: DATS Value Date
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, belnr, gjahr, buzei)
);

-- ---------------------------------------------------------------------------
-- raw_bsid: รายการ AR ที่ยังค้างชำระ (AR Open Items)
-- SAP Table: BSID
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bsid;
CREATE TABLE raw_bsid (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    kunnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสลูกค้า
    umskz       CHAR(1)      NOT NULL DEFAULT ' ',   -- SAP: CHAR(1) Special GL Indicator
    zuonr       VARCHAR(18)  NOT NULL DEFAULT '',    -- SAP: CHAR(18) Assignment
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร
    buzei       INTEGER      NOT NULL,               -- SAP: NUMC(3) เลขที่บรรทัด
    blart       VARCHAR(2),                           -- SAP: CHAR(2) ประเภทเอกสาร
    bldat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    cpudt       DATE,                                 -- SAP: DATS วันที่บันทึก
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    dmbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลท้องถิ่น)
    wrbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเอกสาร)
    shkzg       CHAR(1),                              -- SAP: CHAR(1) Debit/Credit
    hkont       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    zfbdt       DATE,                                 -- SAP: DATS วันที่ฐาน
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระ
    zbd1t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 1
    zbd2t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 2
    zbd3t       INTEGER,                              -- SAP: DEC(3,0) วันครบกำหนด
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    xblnr       VARCHAR(16),                          -- SAP: CHAR(16) Reference
    bschl       VARCHAR(2),                           -- SAP: CHAR(2) Posting Key
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, kunnr, umskz, zuonr, gjahr, belnr, buzei)
);

-- ---------------------------------------------------------------------------
-- raw_bsad: รายการ AR ที่ชำระแล้ว (AR Cleared Items)
-- SAP Table: BSAD — โครงสร้างเหมือน BSID + augdt, augbl
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bsad;
CREATE TABLE raw_bsad (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    kunnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัสลูกค้า
    augdt       DATE         NOT NULL,               -- SAP: DATS วันที่ชำระ/ปิด
    augbl       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสารปิด
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร
    buzei       INTEGER      NOT NULL,               -- SAP: NUMC(3) เลขที่บรรทัด
    umskz       CHAR(1)      DEFAULT ' ',            -- SAP: CHAR(1) Special GL Indicator
    zuonr       VARCHAR(18)  DEFAULT '',             -- SAP: CHAR(18) Assignment
    blart       VARCHAR(2),                           -- SAP: CHAR(2) ประเภทเอกสาร
    bldat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    cpudt       DATE,                                 -- SAP: DATS วันที่บันทึก
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    dmbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลท้องถิ่น)
    wrbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเอกสาร)
    shkzg       CHAR(1),                              -- SAP: CHAR(1) Debit/Credit
    hkont       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    zfbdt       DATE,                                 -- SAP: DATS วันที่ฐาน
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระ
    zbd1t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 1
    zbd2t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 2
    zbd3t       INTEGER,                              -- SAP: DEC(3,0) วันครบกำหนด
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    xblnr       VARCHAR(16),                          -- SAP: CHAR(16) Reference
    bschl       VARCHAR(2),                           -- SAP: CHAR(2) Posting Key
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, kunnr, augdt, augbl, gjahr, belnr, buzei)
);

-- ---------------------------------------------------------------------------
-- raw_bsik: รายการ AP ที่ยังค้างชำระ (AP Open Items)
-- SAP Table: BSIK — โครงสร้างเหมือน BSID แต่ใช้ lifnr แทน kunnr
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bsik;
CREATE TABLE raw_bsik (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    lifnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัส Vendor
    umskz       CHAR(1)      NOT NULL DEFAULT ' ',   -- SAP: CHAR(1) Special GL Indicator
    zuonr       VARCHAR(18)  NOT NULL DEFAULT '',    -- SAP: CHAR(18) Assignment
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร
    buzei       INTEGER      NOT NULL,               -- SAP: NUMC(3) เลขที่บรรทัด
    blart       VARCHAR(2),                           -- SAP: CHAR(2) ประเภทเอกสาร
    bldat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    cpudt       DATE,                                 -- SAP: DATS วันที่บันทึก
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    dmbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลท้องถิ่น)
    wrbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเอกสาร)
    shkzg       CHAR(1),                              -- SAP: CHAR(1) Debit/Credit
    hkont       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    zfbdt       DATE,                                 -- SAP: DATS วันที่ฐาน
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระ
    zbd1t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 1
    zbd2t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 2
    zbd3t       INTEGER,                              -- SAP: DEC(3,0) วันครบกำหนด
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    xblnr       VARCHAR(16),                          -- SAP: CHAR(16) Reference
    bschl       VARCHAR(2),                           -- SAP: CHAR(2) Posting Key
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, lifnr, umskz, zuonr, gjahr, belnr, buzei)
);

-- ---------------------------------------------------------------------------
-- raw_bsak: รายการ AP ที่ชำระแล้ว (AP Cleared Items)
-- SAP Table: BSAK — โครงสร้างเหมือน BSAD แต่ใช้ lifnr
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bsak;
CREATE TABLE raw_bsak (
    bukrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Company Code
    lifnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) รหัส Vendor
    augdt       DATE         NOT NULL,               -- SAP: DATS วันที่ชำระ/ปิด
    augbl       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสารปิด
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) ปีบัญชี
    belnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่เอกสาร
    buzei       INTEGER      NOT NULL,               -- SAP: NUMC(3) เลขที่บรรทัด
    umskz       CHAR(1)      DEFAULT ' ',            -- SAP: CHAR(1) Special GL Indicator
    zuonr       VARCHAR(18)  DEFAULT '',             -- SAP: CHAR(18) Assignment
    blart       VARCHAR(2),                           -- SAP: CHAR(2) ประเภทเอกสาร
    bldat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    cpudt       DATE,                                 -- SAP: DATS วันที่บันทึก
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงินเอกสาร
    dmbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลท้องถิ่น)
    wrbtr       NUMERIC(13,2),                        -- SAP: CURR(13,2) จำนวนเงิน (สกุลเอกสาร)
    shkzg       CHAR(1),                              -- SAP: CHAR(1) Debit/Credit
    hkont       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    zfbdt       DATE,                                 -- SAP: DATS วันที่ฐาน
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) เงื่อนไขการชำระ
    zbd1t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 1
    zbd2t       INTEGER,                              -- SAP: DEC(3,0) วันส่วนลด 2
    zbd3t       INTEGER,                              -- SAP: DEC(3,0) วันครบกำหนด
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    xblnr       VARCHAR(16),                          -- SAP: CHAR(16) Reference
    bschl       VARCHAR(2),                           -- SAP: CHAR(2) Posting Key
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (bukrs, lifnr, augdt, augbl, gjahr, belnr, buzei)
);

-- ---------------------------------------------------------------------------
-- raw_febko: ส่วนหัว Bank Statement (Bank Statement Header)
-- SAP Table: FEBKO
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_febko;
CREATE TABLE raw_febko (
    kukey       VARCHAR(13)  NOT NULL,               -- SAP: CHAR(13) Internal Key ของ Bank Statement
    bukrs       VARCHAR(4),                           -- SAP: CHAR(4) Company Code
    hbkid       VARCHAR(5),                           -- SAP: CHAR(5) House Bank ID
    hktid       VARCHAR(5),                           -- SAP: CHAR(5) Account ID
    azein       VARCHAR(13),                          -- SAP: CHAR(13) Statement Number
    azdat       DATE,                                 -- SAP: DATS วันที่ Statement
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    anfsl       NUMERIC(15,2),                        -- SAP: CURR(15,2) ยอดเปิด (Opening Balance)
    endsl       NUMERIC(15,2),                        -- SAP: CURR(15,2) ยอดปิด (Closing Balance)
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    kanzl       INTEGER,                              -- SAP: INT4 จำนวน Line Items
    num_unposted INTEGER,                             -- จำนวน items ที่ยังไม่ได้ Posting (คำนวณใน ETL)
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kukey)
);

-- ---------------------------------------------------------------------------
-- raw_febep: รายการ Bank Statement (Bank Statement Line Items)
-- SAP Table: FEBEP
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_febep;
CREATE TABLE raw_febep (
    kukey       VARCHAR(13)  NOT NULL,               -- SAP: CHAR(13) Internal Key ของ Bank Statement
    esnum       INTEGER      NOT NULL,               -- SAP: NUMC(5) เลขที่บรรทัด
    budat       DATE,                                 -- SAP: DATS วันที่ Posting
    valut       DATE,                                 -- SAP: DATS Value Date
    kwbtr       NUMERIC(15,2),                        -- SAP: CURR(15,2) จำนวนเงิน
    waers       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    vgext       VARCHAR(35),                          -- SAP: CHAR(35) External Transaction Code
    sgtxt       VARCHAR(50),                          -- SAP: CHAR(50) ข้อความบรรทัด
    kref1       VARCHAR(20),                          -- SAP: CHAR(20) Reference 1
    kref2       VARCHAR(20),                          -- SAP: CHAR(20) Reference 2
    bvort       VARCHAR(20),                          -- SAP: CHAR(20) Bank Transaction Code
    nbbln       VARCHAR(10),                          -- SAP: CHAR(10) เลขที่เอกสาร FI ที่ Posting
    nbgjr       INTEGER,                              -- SAP: NUMC(4) ปีบัญชีของเอกสาร FI
    epbz        CHAR(1),                              -- SAP: CHAR(1) สถานะ Posting (' '=open, 'P'=posted, 'I'=ignored)
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kukey, esnum)
);

-- =============================================================================
-- กลุ่ม C1: Sales Orders (6 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_vbak: ส่วนหัว Sales Order
-- SAP Table: VBAK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbak;
CREATE TABLE raw_vbak (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Sales Document
    erdat       DATE,                                 -- SAP: DATS วันที่สร้าง
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    audat       DATE,                                 -- SAP: DATS วันที่เอกสาร
    vbtyp       CHAR(1),                              -- SAP: CHAR(1) Document Category (C=SO)
    auart       VARCHAR(4),                           -- SAP: CHAR(4) Document Type (TA=standard, ZOR=Z order)
    augru       VARCHAR(3),                           -- SAP: CHAR(3) Order Reason
    vkorg       VARCHAR(4),                           -- SAP: CHAR(4) Sales Organization
    vtweg       VARCHAR(2),                           -- SAP: CHAR(2) Distribution Channel
    spart       VARCHAR(2),                           -- SAP: CHAR(2) Division
    kunnr       VARCHAR(10),                          -- SAP: CHAR(10) Sold-to Customer
    waerk       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน SD Document
    kurst       VARCHAR(4),                           -- SAP: CHAR(4) Exchange Rate Type
    netwr       NUMERIC(15,2),                        -- SAP: CURR(15,2) มูลค่าสุทธิ
    bstnk       VARCHAR(20),                          -- SAP: CHAR(20) Customer PO Number
    gbstk       CHAR(1),                              -- SAP: CHAR(1) Overall Processing Status
    lfstk       CHAR(1),                              -- SAP: CHAR(1) Delivery Status
    fkstk       CHAR(1),                              -- SAP: CHAR(1) Billing Status
    abstk       CHAR(1),                              -- SAP: CHAR(1) Rejection Status
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln)
);

-- ---------------------------------------------------------------------------
-- raw_vbap: รายการ Sales Order (SO Line Items)
-- SAP Table: VBAP
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbap;
CREATE TABLE raw_vbap (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Sales Document
    posnr       INTEGER      NOT NULL,               -- SAP: NUMC(6) เลขที่ Item (÷10000 จาก SAP)
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    arktx       VARCHAR(40),                          -- SAP: CHAR(40) Short Text
    pstyv       VARCHAR(4),                           -- SAP: CHAR(4) Item Category
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    lgort       VARCHAR(4),                           -- SAP: CHAR(4) Storage Location
    kwmeng      NUMERIC(13,3),                        -- SAP: QUAN(13,3) Order Quantity
    vrkme       VARCHAR(3),                           -- SAP: UNIT(3) Sales Unit
    netwr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Net Value
    netpr       NUMERIC(11,2),                        -- SAP: DEC(11,2) Net Price
    kpein       INTEGER,                              -- SAP: DEC(5,0) Pricing Unit
    kmein       VARCHAR(3),                           -- SAP: UNIT(3) Pricing UoM
    zmeng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Target Quantity
    zieme       VARCHAR(3),                           -- SAP: UNIT(3) Target UoM
    prctr       VARCHAR(10),                          -- SAP: CHAR(10) Profit Center
    edatu       DATE,                                 -- SAP: DATS Requested Delivery Date
    abgru       VARCHAR(2),                           -- SAP: CHAR(2) Rejection Reason
    gbsta       CHAR(1),                              -- SAP: CHAR(1) Item Overall Status
    lfgsa       CHAR(1),                              -- SAP: CHAR(1) Item Delivery Status
    fksaa       CHAR(1),                              -- SAP: CHAR(1) Item Billing Status
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln, posnr)
);

-- ---------------------------------------------------------------------------
-- raw_vbep: Schedule Lines ของ SO (⭐ สำคัญมากสำหรับ Forecast)
-- SAP Table: VBEP
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbep;
CREATE TABLE raw_vbep (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Sales Document
    posnr       INTEGER      NOT NULL,               -- SAP: NUMC(6) เลขที่ Item
    etenr       INTEGER      NOT NULL,               -- SAP: NUMC(4) Schedule Line Number
    edatu       DATE,                                 -- SAP: DATS Confirmed Delivery Date
    ezeit       TIME,                                 -- SAP: TIMS Delivery Time
    wmeng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Confirmed Quantity
    bmeng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Delivered Quantity
    ettyp       VARCHAR(2),                           -- SAP: CHAR(2) Schedule Line Category
    lifsp       VARCHAR(2),                           -- SAP: CHAR(2) Delivery Block Reason
    cmpnt       CHAR(1),                              -- SAP: CHAR(1) Credit Check Status
    prgrs       VARCHAR(1),                           -- SAP: CHAR(1) Date Type
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln, posnr, etenr)
);

-- ---------------------------------------------------------------------------
-- raw_vbkd: Business Data ระดับ SO Line (Payment/Incoterms Override)
-- SAP Table: VBKD
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbkd;
CREATE TABLE raw_vbkd (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Sales Document
    posnr       INTEGER      NOT NULL,               -- SAP: NUMC(6) Item No (0=header, else line)
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) Payment Term Override
    zlsch       VARCHAR(1),                           -- SAP: CHAR(1) Payment Method
    inco1       VARCHAR(3),                           -- SAP: CHAR(3) Incoterms Part 1
    inco2       VARCHAR(28),                          -- SAP: CHAR(28) Incoterms Part 2
    bstkd       VARCHAR(35),                          -- SAP: CHAR(35) PO Number
    waerk       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    prsdt       DATE,                                 -- SAP: DATS Pricing Date
    fkdat       DATE,                                 -- SAP: DATS Billing Date
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln, posnr)
);

-- ---------------------------------------------------------------------------
-- raw_vbrk: ส่วนหัว Billing Document (Invoice Header)
-- SAP Table: VBRK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbrk;
CREATE TABLE raw_vbrk (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Billing Document
    fkart       VARCHAR(4),                           -- SAP: CHAR(4) Billing Type (F2=invoice, G2=credit ฯลฯ)
    fktyp       CHAR(1),                              -- SAP: CHAR(1) Billing Category
    vbtyp       CHAR(1),                              -- SAP: CHAR(1) Document Category
    waerk       VARCHAR(5),                           -- SAP: CUKY(5) สกุลเงิน
    kursrf      NUMERIC(9,5),                         -- SAP: DEC(9,5) Exchange Rate
    kunrg       VARCHAR(10),                          -- SAP: CHAR(10) Payer Customer
    kunag       VARCHAR(10),                          -- SAP: CHAR(10) Sold-to Customer
    fkdat       DATE,                                 -- SAP: DATS Billing Date
    erdat       DATE,                                 -- SAP: DATS Created On
    netwr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Net Value
    mwsbk       NUMERIC(15,2),                        -- SAP: CURR(15,2) Tax Amount
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) Payment Term
    zlsch       VARCHAR(1),                           -- SAP: CHAR(1) Payment Method
    rfbsk       CHAR(1),                              -- SAP: CHAR(1) Transfer to Accounting Status
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln)
);

-- ---------------------------------------------------------------------------
-- raw_vbrp: รายการ Billing Document (Invoice Line Items)
-- SAP Table: VBRP
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vbrp;
CREATE TABLE raw_vbrp (
    vbeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ Billing Document
    posnr       INTEGER      NOT NULL,               -- SAP: NUMC(6) เลขที่ Item
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    fkimg       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Billed Quantity
    vrkme       VARCHAR(3),                           -- SAP: UNIT(3) Sales Unit
    netwr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Net Value
    netpr       NUMERIC(11,2),                        -- SAP: DEC(11,2) Net Price
    mwsbp       NUMERIC(13,2),                        -- SAP: CURR(13,2) Tax Amount (Line)
    vgbel       VARCHAR(10),                          -- SAP: CHAR(10) Reference SO/Delivery Number
    vgpos       INTEGER,                              -- SAP: NUMC(6) Reference Item
    prctr       VARCHAR(10),                          -- SAP: CHAR(10) Profit Center
    kostl       VARCHAR(10),                          -- SAP: CHAR(10) Cost Center
    aubel       VARCHAR(10),                          -- SAP: CHAR(10) Originating SO Number
    aupos       INTEGER,                              -- SAP: NUMC(6) Originating Item
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (vbeln, posnr)
);

-- =============================================================================
-- กลุ่ม C2: Purchase Orders (5 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_ekko: ส่วนหัว Purchase Order
-- SAP Table: EKKO
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_ekko;
CREATE TABLE raw_ekko (
    ebeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ PO
    bukrs       VARCHAR(4),                           -- SAP: CHAR(4) Company Code
    bstyp       CHAR(1),                              -- SAP: CHAR(1) Document Category (F=PO)
    bsart       VARCHAR(4),                           -- SAP: CHAR(4) Document Type (NB=standard)
    loekz       CHAR(1),                              -- SAP: CHAR(1) Deletion Flag
    statu       CHAR(1),                              -- SAP: CHAR(1) Status
    aedat       DATE,                                 -- SAP: DATS Last Changed
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    bedat       DATE,                                 -- SAP: DATS PO Date
    lifnr       VARCHAR(10),                          -- SAP: CHAR(10) Vendor
    ekorg       VARCHAR(4),                           -- SAP: CHAR(4) Purchasing Organization
    ekgrp       VARCHAR(3),                           -- SAP: CHAR(3) Purchasing Group
    waers       VARCHAR(5),                           -- SAP: CUKY(5) Currency
    wkurs       NUMERIC(9,5),                         -- SAP: DEC(9,5) Exchange Rate
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) Payment Term
    inco1       VARCHAR(3),                           -- SAP: CHAR(3) Incoterms Part 1
    inco2       VARCHAR(28),                          -- SAP: CHAR(28) Incoterms Part 2
    frgke       CHAR(1),                              -- SAP: CHAR(1) Release Status
    frgzu       VARCHAR(8),                           -- SAP: CHAR(8) Release Indicator
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (ebeln)
);

-- ---------------------------------------------------------------------------
-- raw_ekpo: รายการ Purchase Order (PO Line Items)
-- SAP Table: EKPO
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_ekpo;
CREATE TABLE raw_ekpo (
    ebeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ PO
    ebelp       INTEGER      NOT NULL,               -- SAP: NUMC(5) เลขที่ Line
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    txz01       VARCHAR(40),                          -- SAP: CHAR(40) Short Text
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    lgort       VARCHAR(4),                           -- SAP: CHAR(4) Storage Location
    menge       NUMERIC(13,3),                        -- SAP: QUAN(13,3) PO Quantity
    meins       VARCHAR(3),                           -- SAP: UNIT(3) Order Unit
    bprme       VARCHAR(3),                           -- SAP: UNIT(3) Order Price Unit
    netpr       NUMERIC(11,2),                        -- SAP: DEC(11,2) Net Price
    peinh       NUMERIC(5,0),                         -- SAP: DEC(5,0) Price Unit
    netwr       NUMERIC(13,2),                        -- SAP: CURR(13,2) Net Value
    eindt       DATE,                                 -- SAP: DATS Delivery Date (Fallback)
    sakto       VARCHAR(10),                          -- SAP: CHAR(10) GL Account
    kostl       VARCHAR(10),                          -- SAP: CHAR(10) Cost Center
    loekz       CHAR(1),                              -- SAP: CHAR(1) Deletion Flag
    elikz       CHAR(1),                              -- SAP: CHAR(1) Delivery Completed ('X')
    repos       CHAR(1),                              -- SAP: CHAR(1) Invoice Receipt Indicator
    webre       CHAR(1),                              -- SAP: CHAR(1) GR-Based Invoice Verification
    pstyp       CHAR(1),                              -- SAP: CHAR(1) Item Category
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (ebeln, ebelp)
);

-- ---------------------------------------------------------------------------
-- raw_eket: ตารางส่งมอบ PO (PO Delivery Schedule)
-- SAP Table: EKET
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_eket;
CREATE TABLE raw_eket (
    ebeln       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) เลขที่ PO
    ebelp       INTEGER      NOT NULL,               -- SAP: NUMC(5) เลขที่ Line
    etenr       INTEGER      NOT NULL,               -- SAP: NUMC(4) Schedule Line Number
    eindt       DATE,                                 -- SAP: DATS Delivery Date
    slfdt       DATE,                                 -- SAP: DATS Statistical Date
    menge       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Scheduled Quantity
    wemng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) GR Quantity So Far
    remng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Open Quantity
    ammng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Reservation Quantity
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (ebeln, ebelp, etenr)
);

-- ---------------------------------------------------------------------------
-- raw_eina: ข้อมูล Purchasing Info Record (General)
-- SAP Table: EINA
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_eina;
CREATE TABLE raw_eina (
    infnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) Info Record Number
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    lifnr       VARCHAR(10),                          -- SAP: CHAR(10) Vendor
    loekz       CHAR(1),                              -- SAP: CHAR(1) Deletion Flag
    ekorg_default VARCHAR(4),                         -- SAP: CHAR(4) Default Purchasing Org
    urzla       VARCHAR(3),                           -- SAP: CHAR(3) Country of Origin
    erdat       DATE,                                 -- SAP: DATS Created On
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (infnr)
);

-- ---------------------------------------------------------------------------
-- raw_eine: ข้อมูล Purchasing Info Record (Purchasing Org Level)
-- SAP Table: EINE
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_eine;
CREATE TABLE raw_eine (
    infnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) Info Record Number
    ekorg       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Purchasing Organization
    esokz       CHAR(1)      NOT NULL DEFAULT '0',   -- SAP: CHAR(1) Info Record Type
    werks       VARCHAR(4)   NOT NULL DEFAULT '',    -- SAP: CHAR(4) Plant
    netpr       NUMERIC(11,2),                        -- SAP: DEC(11,2) Net Price
    peinh       NUMERIC(5,0),                         -- SAP: DEC(5,0) Price Unit
    bprme       VARCHAR(3),                           -- SAP: UNIT(3) Order Price Unit
    aplfz       INTEGER,                              -- SAP: INT4 Planned Delivery Time (วัน)
    zterm       VARCHAR(4),                           -- SAP: CHAR(4) Payment Term
    inco1       VARCHAR(3),                           -- SAP: CHAR(3) Incoterms Part 1
    inco2       VARCHAR(28),                          -- SAP: CHAR(28) Incoterms Part 2
    waers       VARCHAR(5),                           -- SAP: CUKY(5) Currency
    aedat       DATE,                                 -- SAP: DATS Last Changed
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (infnr, ekorg, esokz, werks)
);

-- =============================================================================
-- กลุ่ม C3: MRP & Production (5 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_plaf: Planned Orders (ใบสั่งผลิตแผน)
-- SAP Table: PLAF
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_plaf;
CREATE TABLE raw_plaf (
    plnum       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) Planned Order Number
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    plwrk       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    pltyp       VARCHAR(2),                           -- SAP: CHAR(2) Order Type
    psttr       DATE,                                 -- SAP: DATS Planned Start Date
    pedtr       DATE,                                 -- SAP: DATS Planned Finish Date
    gsmng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Total Quantity
    meins       VARCHAR(3),                           -- SAP: UNIT(3) Unit
    umkzv       CHAR(1),                              -- SAP: CHAR(1) Conversion Indicator
    plart       CHAR(1),                              -- SAP: CHAR(1) Order Type
    beskz       CHAR(1),                              -- SAP: CHAR(1) Procurement Type
    sobsl       VARCHAR(2),                           -- SAP: CHAR(2) Special Procurement
    aufnr       VARCHAR(12),                          -- SAP: CHAR(12) Converted to Production Order
    erdat       DATE,                                 -- SAP: DATS Created On
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (plnum)
);

-- ---------------------------------------------------------------------------
-- raw_mdtb: MRP Elements (สร้างโดย MRP Run — ไม่มี natural PK)
-- SAP Table: MDTB | หมายเหตุ: SAP ตารางจริงสร้างใหม่ทุก MRP run ใช้ BIGSERIAL เป็น synthetic PK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_mdtb;
CREATE TABLE raw_mdtb (
    dbtnr       BIGSERIAL    NOT NULL,               -- Synthetic PK (ไม่มีใน SAP จริง)
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    plnum       VARCHAR(10),                          -- SAP: CHAR(10) Planned Order Ref
    pltyp       VARCHAR(2),                           -- SAP: CHAR(2) Order Type
    delkz       VARCHAR(2),                           -- SAP: CHAR(2) MRP Element (BB=stock, BE=PO, VB=SO, PA=plan order)
    dat00       DATE,                                 -- SAP: DATS Date
    dat01       DATE,                                 -- SAP: DATS Date 2
    mng01       NUMERIC(15,3),                        -- SAP: QUAN(15,3) Receipt Quantity
    mng02       NUMERIC(15,3),                        -- SAP: QUAN(15,3) Issue Quantity
    mng03       NUMERIC(15,3),                        -- SAP: QUAN(15,3) Available Quantity
    beskz       CHAR(1),                              -- SAP: CHAR(1) Procurement Type
    wagru       CHAR(1),                              -- SAP: CHAR(1) Exception Flag
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (dbtnr)
);

-- ---------------------------------------------------------------------------
-- raw_resb: Reservations (ของที่จองไว้สำหรับการผลิต)
-- SAP Table: RESB
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_resb;
CREATE TABLE raw_resb (
    rsnum       INTEGER      NOT NULL,               -- SAP: NUMC(10) Reservation Number
    rspos       INTEGER      NOT NULL,               -- SAP: NUMC(4) Item Number
    rsart       CHAR(1),                              -- SAP: CHAR(1) Reservation Type
    bdart       VARCHAR(2),                           -- SAP: CHAR(2) Requirement Type
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    bdter       DATE,                                 -- SAP: DATS Requirement Date
    bdmng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Requirement Quantity
    enmng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Issued Quantity
    meins       VARCHAR(3),                           -- SAP: UNIT(3) Base Unit
    aufnr       VARCHAR(12),                          -- SAP: CHAR(12) Production Order
    kzear       CHAR(1),                              -- SAP: CHAR(1) Completion Flag
    xloek       CHAR(1),                              -- SAP: CHAR(1) Deletion Flag
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (rsnum, rspos)
);

-- ---------------------------------------------------------------------------
-- raw_aufk: Order Master Data
-- SAP Table: AUFK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_aufk;
CREATE TABLE raw_aufk (
    aufnr       VARCHAR(12)  NOT NULL,               -- SAP: CHAR(12) Order Number
    auart       VARCHAR(4),                           -- SAP: CHAR(4) Order Type
    autyp       INTEGER,                              -- SAP: INT4 Order Category (10=production, 20=PM ฯลฯ)
    bukrs       VARCHAR(4),                           -- SAP: CHAR(4) Company Code
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    kostv       VARCHAR(10),                          -- SAP: CHAR(10) Responsible Cost Center
    erdat       DATE,                                 -- SAP: DATS Created On
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    aedat       DATE,                                 -- SAP: DATS Last Changed
    ktext       VARCHAR(40),                          -- SAP: CHAR(40) Description
    sysstat     VARCHAR(40),                          -- SAP: CHAR(40) System Status Mask
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (aufnr)
);

-- ---------------------------------------------------------------------------
-- raw_afko: Production Order Header
-- SAP Table: AFKO
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_afko;
CREATE TABLE raw_afko (
    aufnr       VARCHAR(12)  NOT NULL,               -- SAP: CHAR(12) Production Order Number
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุที่ผลิต
    werks       VARCHAR(4),                           -- SAP: CHAR(4) Plant
    gstrp       DATE,                                 -- SAP: DATS Planned Start Date
    gltrp       DATE,                                 -- SAP: DATS Planned Finish Date
    gstri       DATE,                                 -- SAP: DATS Actual Start Date
    gltri       DATE,                                 -- SAP: DATS Actual Finish Date
    gamng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Total Quantity
    gmein       VARCHAR(3),                           -- SAP: UNIT(3) Unit
    igmng       NUMERIC(13,3),                        -- SAP: QUAN(13,3) Yielded Quantity
    plnum       VARCHAR(10),                          -- SAP: CHAR(10) Planned Order Ref
    aufpl       INTEGER,                              -- SAP: INT4 Routing Counter
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (aufnr)
);

-- =============================================================================
-- กลุ่ม C4: Budget (2 ตาราง — ⭐ สำคัญ)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_bpja: งบประมาณรายปีตาม Cost Element
-- SAP Table: BPJA
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_bpja;
CREATE TABLE raw_bpja (
    kokrs       VARCHAR(4)   NOT NULL,               -- SAP: CHAR(4) Controlling Area
    objnr       VARCHAR(22)  NOT NULL,               -- SAP: CHAR(22) Object Number
    gjahr       INTEGER      NOT NULL,               -- SAP: NUMC(4) Fiscal Year
    versn       VARCHAR(3)   NOT NULL,               -- SAP: CHAR(3) Version ('0'=current plan)
    wrttp       VARCHAR(2)   NOT NULL,               -- SAP: CHAR(2) Value Type ('01'=plan, '04'=actual)
    ktosl       VARCHAR(3)   NOT NULL,               -- SAP: CHAR(3) Transaction Key
    vrgng       VARCHAR(4),                           -- SAP: CHAR(4) CO Business Transaction
    kstar       VARCHAR(10),                          -- SAP: CHAR(10) Cost Element
    twaer       VARCHAR(5),                           -- SAP: CUKY(5) Transaction Currency
    wtjhr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Annual Total Amount
    wtg001      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 01 (Jan)
    wtg002      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 02 (Feb)
    wtg003      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 03 (Mar)
    wtg004      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 04 (Apr)
    wtg005      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 05 (May)
    wtg006      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 06 (Jun)
    wtg007      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 07 (Jul)
    wtg008      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 08 (Aug)
    wtg009      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 09 (Sep)
    wtg010      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 10 (Oct)
    wtg011      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 11 (Nov)
    wtg012      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 12 (Dec)
    wtg013      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 13
    wtg014      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 14
    wtg015      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 15
    wtg016      NUMERIC(15,2),                        -- SAP: CURR(15,2) Period 16
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kokrs, objnr, gjahr, versn, wrttp, ktosl)
);

-- ---------------------------------------------------------------------------
-- raw_cosp: Cost Postings by Period (External)
-- SAP Table: COSP | ใช้ BIGSERIAL เป็น synthetic PK เพราะ natural key ยาวมาก
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_cosp;
CREATE TABLE raw_cosp (
    lfdnr       BIGSERIAL    NOT NULL,               -- Synthetic PK (ไม่มีใน SAP จริง)
    kokrs       VARCHAR(4),                           -- SAP: CHAR(4) Controlling Area
    objnr       VARCHAR(22),                          -- SAP: CHAR(22) Object Number
    gjahr       INTEGER,                              -- SAP: NUMC(4) Fiscal Year
    wrttp       VARCHAR(2),                           -- SAP: CHAR(2) Value Type
    versn       VARCHAR(3),                           -- SAP: CHAR(3) Version
    kstar       VARCHAR(10),                          -- SAP: CHAR(10) Cost Element
    hrkft       VARCHAR(4),                           -- SAP: CHAR(4) Origin
    vrgng       VARCHAR(4),                           -- SAP: CHAR(4) CO Business Transaction
    parob       VARCHAR(22),                          -- SAP: CHAR(22) Partner Object
    twaer       VARCHAR(5),                           -- SAP: CUKY(5) Transaction Currency
    wkg001      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 01
    wkg002      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 02
    wkg003      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 03
    wkg004      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 04
    wkg005      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 05
    wkg006      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 06
    wkg007      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 07
    wkg008      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 08
    wkg009      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 09
    wkg010      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 10
    wkg011      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 11
    wkg012      NUMERIC(15,2),                        -- SAP: CURR(15,2) Amount Period 12
    meg001      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 01
    meg002      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 02
    meg003      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 03
    meg004      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 04
    meg005      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 05
    meg006      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 06
    meg007      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 07
    meg008      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 08
    meg009      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 09
    meg010      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 10
    meg011      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 11
    meg012      NUMERIC(15,3),                        -- SAP: QUAN(15,3) Quantity Period 12
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (lfdnr)
);

-- =============================================================================
-- กลุ่ม C5: Shipment & Cost (4 ตาราง)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- raw_vttk: ส่วนหัว Shipment
-- SAP Table: VTTK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vttk;
CREATE TABLE raw_vttk (
    tknum       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) Shipment Number
    shtyp       VARCHAR(4),                           -- SAP: CHAR(4) Shipment Type
    erdat       DATE,                                 -- SAP: DATS Created On
    ernam       VARCHAR(12),                          -- SAP: CHAR(12) ผู้สร้าง
    vsart       VARCHAR(2),                           -- SAP: CHAR(2) Shipping Type
    route       VARCHAR(6),                           -- SAP: CHAR(6) Route
    tplst       VARCHAR(10),                          -- SAP: CHAR(10) Shipping Point
    sttrg       CHAR(1),                              -- SAP: CHAR(1) Shipment Status
    dtmeg       DATE,                                 -- SAP: DATS Planning Date
    dtmen       DATE,                                 -- SAP: DATS Check-in Date
    dtdcl       DATE,                                 -- SAP: DATS Load Start Date
    dtdce       DATE,                                 -- SAP: DATS Load End Date
    dtcom       DATE,                                 -- SAP: DATS Shipment Completion Date
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (tknum)
);

-- ---------------------------------------------------------------------------
-- raw_vfkk: Freight Cost Document
-- SAP Table: VFKK
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_vfkk;
CREATE TABLE raw_vfkk (
    frbnr       VARCHAR(10)  NOT NULL,               -- SAP: CHAR(10) Freight Cost Doc Number
    frpos       INTEGER      NOT NULL,               -- SAP: NUMC(4) Item Number
    tknum       VARCHAR(10),                          -- SAP: CHAR(10) Shipment Number
    erdat       DATE,                                 -- SAP: DATS Created On
    lifnr       VARCHAR(10),                          -- SAP: CHAR(10) Forwarding Agent (Vendor)
    netwr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Net Amount
    mwsbk       NUMERIC(13,2),                        -- SAP: CURR(13,2) Tax Amount
    waers       VARCHAR(5),                           -- SAP: CUKY(5) Currency
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (frbnr, frpos)
);

-- ---------------------------------------------------------------------------
-- raw_keko: Costing Header
-- SAP Table: KEKO
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_keko;
CREATE TABLE raw_keko (
    kalnr       INTEGER      NOT NULL,               -- SAP: NUMC(12) Cost Estimate Number
    matnr       VARCHAR(18),                          -- SAP: CHAR(18) รหัสวัสดุ
    bwkey       VARCHAR(4),                           -- SAP: CHAR(4) Valuation Area
    kalka       VARCHAR(2),                           -- SAP: CHAR(2) Costing Type
    kalkd       DATE,                                 -- SAP: DATS Costing Date
    adatu       DATE,                                 -- SAP: DATS Valid From
    bdatj       INTEGER,                              -- SAP: NUMC(4) Posting Year
    prsdt       DATE,                                 -- SAP: DATS Pricing Date
    waers       VARCHAR(5),                           -- SAP: CUKY(5) Currency
    statu       VARCHAR(2),                           -- SAP: CHAR(2) Status (KA=created, FR=released, MV=marked, VO=updated)
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kalnr)
);

-- ---------------------------------------------------------------------------
-- raw_keph: Costing Items (รายการต้นทุน)
-- SAP Table: KEPH
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS raw_keph;
CREATE TABLE raw_keph (
    kalnr       INTEGER      NOT NULL,               -- SAP: NUMC(12) Cost Estimate Number
    tvers       INTEGER      NOT NULL,               -- SAP: NUMC(2) Version
    lfdnr       INTEGER      NOT NULL,               -- SAP: NUMC(4) Line Number
    bwvar       VARCHAR(2),                           -- SAP: CHAR(2) Valuation Variant
    gespr       NUMERIC(15,2),                        -- SAP: CURR(15,2) Total Fixed Cost
    gepre       NUMERIC(15,2),                        -- SAP: CURR(15,2) Total Cost
    gestl       NUMERIC(15,3),                        -- SAP: QUAN(15,3) Total Quantity
    wertn       NUMERIC(15,2),                        -- SAP: CURR(15,2) Material Cost
    wertv       NUMERIC(15,2),                        -- SAP: CURR(15,2) Variable Cost
    wertf       NUMERIC(15,2),                        -- SAP: CURR(15,2) Fixed Cost
    peinh       NUMERIC(5,0),                         -- SAP: DEC(5,0) Price Unit
    -- Audit columns
    etl_run_id      VARCHAR(36),
    etl_loaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_system   VARCHAR(20) DEFAULT 'SAP_ECC_PRD',
    PRIMARY KEY (kalnr, tvers, lfdnr)
);
