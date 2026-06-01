-- ============================================================
--  SAP Staging Tables — Cashflow Intelligence Platform
--  Database : SQL Server (T-SQL)
--  Schema   : sap_stg
--
--  สร้าง Staging Layer สำหรับรับข้อมูลจาก SAP
--  อ้างอิง: docs/sap-data-sources.md
-- ============================================================

-- ============================================================
-- SCHEMA
-- ============================================================
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'sap_stg')
    EXEC('CREATE SCHEMA sap_stg')
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART A — ACTUAL CASHFLOW                               ║
-- ╚══════════════════════════════════════════════════════════╝

-- ------------------------------------------------------------
-- A1: BKPF — Accounting Document Header
-- Module: FI | JOIN กับ BSEG: mandt+bukrs+belnr+gjahr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.bkpf') AND type = 'U')
CREATE TABLE sap_stg.bkpf (
    mandt           CHAR(3)         NOT NULL,   -- Client
    bukrs           CHAR(4)         NOT NULL,   -- Company Code
    belnr           VARCHAR(10)     NOT NULL,   -- Accounting Document No
    gjahr           CHAR(4)         NOT NULL,   -- Fiscal Year

    blart           VARCHAR(2)      NULL,       -- Document Type (DZ/KZ/ZP/SA/AB)
    budat           DATE            NULL,       -- Posting Date          <- cashflow_date
    bldat           DATE            NULL,       -- Document Date
    waers           CHAR(5)         NULL,       -- Currency
    bktxt           VARCHAR(25)     NULL,       -- Document Header Text
    stblg           VARCHAR(10)     NULL,       -- Reversal Doc No       <- filter = ''
    stjah           CHAR(4)         NULL,       -- Reversal Fiscal Year

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_bkpf PRIMARY KEY (mandt, bukrs, belnr, gjahr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bkpf_bukrs_budat'
               AND object_id = OBJECT_ID('sap_stg.bkpf'))
    CREATE INDEX idx_bkpf_bukrs_budat ON sap_stg.bkpf (bukrs, budat)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bkpf_blart'
               AND object_id = OBJECT_ID('sap_stg.bkpf'))
    CREATE INDEX idx_bkpf_blart ON sap_stg.bkpf (blart)
GO

-- ------------------------------------------------------------
-- A2: BSEG — Accounting Document Segment (Line Items)
-- Module: FI | JOIN กับ BKPF: mandt+bukrs+belnr+gjahr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.bseg') AND type = 'U')
CREATE TABLE sap_stg.bseg (
    mandt           CHAR(3)         NOT NULL,
    bukrs           CHAR(4)         NOT NULL,
    belnr           VARCHAR(10)     NOT NULL,
    gjahr           CHAR(4)         NOT NULL,
    buzei           VARCHAR(3)      NOT NULL,   -- Line Item Number

    koart           CHAR(1)         NULL,       -- Account Type: D=Customer K=Vendor S=GL
    kunnr           VARCHAR(10)     NULL,       -- Customer No  (koart='D')
    lifnr           VARCHAR(10)     NULL,       -- Vendor No    (koart='K')
    hkont           VARCHAR(10)     NULL,       -- GL Account   -> map to CF Group
    dmbtr           NUMERIC(15,2)   NULL,       -- Amount Local Currency (THB)
    wrbtr           NUMERIC(15,2)   NULL,       -- Amount Document Currency
    waers           CHAR(5)         NULL,       -- Document Currency
    shkzg           CHAR(1)         NULL,       -- S=Debit (เงินออก)  H=Credit (เงินเข้า)
    zuonr           VARCHAR(18)     NULL,       -- Assignment
    sgtxt           VARCHAR(50)     NULL,       -- Item Text
    zfbdt           DATE            NULL,       -- Baseline Date for Payment
    zterm           VARCHAR(4)      NULL,       -- Payment Terms

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_bseg PRIMARY KEY (mandt, bukrs, belnr, gjahr, buzei)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bseg_doc'
               AND object_id = OBJECT_ID('sap_stg.bseg'))
    CREATE INDEX idx_bseg_doc   ON sap_stg.bseg (bukrs, belnr, gjahr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bseg_kunnr'
               AND object_id = OBJECT_ID('sap_stg.bseg'))
    CREATE INDEX idx_bseg_kunnr ON sap_stg.bseg (kunnr) WHERE kunnr IS NOT NULL
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bseg_lifnr'
               AND object_id = OBJECT_ID('sap_stg.bseg'))
    CREATE INDEX idx_bseg_lifnr ON sap_stg.bseg (lifnr) WHERE lifnr IS NOT NULL
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_bseg_hkont'
               AND object_id = OBJECT_ID('sap_stg.bseg'))
    CREATE INDEX idx_bseg_hkont ON sap_stg.bseg (hkont)
GO

-- ------------------------------------------------------------
-- A3: FEBEP — Electronic Bank Statement Line Items
-- Module: FI-BL
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.febep') AND type = 'U')
CREATE TABLE sap_stg.febep (
    mandt           CHAR(3)         NOT NULL,
    bukrs           CHAR(4)         NOT NULL,
    hbkid           VARCHAR(5)      NOT NULL,   -- House Bank ID
    hktid           VARCHAR(5)      NOT NULL,   -- Account ID
    aznum           VARCHAR(10)     NOT NULL,   -- Statement Number
    azpos           VARCHAR(5)      NOT NULL,   -- Line Position

    budat           DATE            NULL,       -- Posting Date
    valut           DATE            NULL,       -- Value Date          <- cashflow_date
    wrbtr           NUMERIC(15,2)   NULL,       -- Amount
    waers           CHAR(5)         NULL,       -- Currency
    shkzg           CHAR(1)         NULL,       -- S=Debit  H=Credit
    vorgn           VARCHAR(4)      NULL,       -- Transaction Type
    sgtxt           VARCHAR(50)     NULL,       -- Description

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_febep PRIMARY KEY (mandt, bukrs, hbkid, hktid, aznum, azpos)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_febep_valut'
               AND object_id = OBJECT_ID('sap_stg.febep'))
    CREATE INDEX idx_febep_valut ON sap_stg.febep (bukrs, valut)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART B — FORECAST INFLOW                               ║
-- ╚══════════════════════════════════════════════════════════╝

-- ------------------------------------------------------------
-- B1: VBAK — Sales Order Header
-- Module: SD | JOIN กับ VBAP: mandt+vbeln
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.vbak') AND type = 'U')
CREATE TABLE sap_stg.vbak (
    mandt           CHAR(3)         NOT NULL,
    vbeln           VARCHAR(10)     NOT NULL,   -- Sales Order No

    vbtyp           CHAR(1)         NULL,       -- Category: C=Order G=QtyContract K=ValContract
    auart           VARCHAR(4)      NULL,       -- Sales Doc Type
    kunnr           VARCHAR(10)     NULL,       -- Sold-to Customer
    netwr           NUMERIC(15,2)   NULL,       -- Net Order Value
    waers           CHAR(5)         NULL,       -- Currency
    audat           DATE            NULL,       -- Order Date
    vdatu           DATE            NULL,       -- Requested Delivery Date
    kdatb           DATE            NULL,       -- Contract Valid From
    kdate           DATE            NULL,       -- Contract Valid To
    vkorg           VARCHAR(4)      NULL,       -- Sales Org

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_vbak PRIMARY KEY (mandt, vbeln)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbak_kunnr'
               AND object_id = OBJECT_ID('sap_stg.vbak'))
    CREATE INDEX idx_vbak_kunnr ON sap_stg.vbak (kunnr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbak_vbtyp'
               AND object_id = OBJECT_ID('sap_stg.vbak'))
    CREATE INDEX idx_vbak_vbtyp ON sap_stg.vbak (vbtyp)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbak_kdate'
               AND object_id = OBJECT_ID('sap_stg.vbak'))
    CREATE INDEX idx_vbak_kdate ON sap_stg.vbak (kdate)
GO

-- ------------------------------------------------------------
-- B2: VBAP — Sales Order Item
-- JOIN กับ VBAK: mandt+vbeln | JOIN กับ VBEP: mandt+vbeln+posnr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.vbap') AND type = 'U')
CREATE TABLE sap_stg.vbap (
    mandt           CHAR(3)         NOT NULL,
    vbeln           VARCHAR(10)     NOT NULL,
    posnr           VARCHAR(6)      NOT NULL,   -- Item Number

    matnr           VARCHAR(18)     NULL,       -- Material No
    arktx           VARCHAR(40)     NULL,       -- Short Text
    netwr           NUMERIC(15,2)   NULL,       -- Net Value (Item)
    kwmeng          NUMERIC(15,3)   NULL,       -- Order Qty
    meins           VARCHAR(3)      NULL,       -- Unit of Measure
    abgru           VARCHAR(2)      NULL,       -- Rejection Reason    <- filter = ''

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_vbap PRIMARY KEY (mandt, vbeln, posnr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbap_vbeln'
               AND object_id = OBJECT_ID('sap_stg.vbap'))
    CREATE INDEX idx_vbap_vbeln ON sap_stg.vbap (vbeln)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbap_matnr'
               AND object_id = OBJECT_ID('sap_stg.vbap'))
    CREATE INDEX idx_vbap_matnr ON sap_stg.vbap (matnr)
GO

-- ------------------------------------------------------------
-- B3: VBEP — Sales Order Schedule Lines  *** KEY TABLE ***
-- edatu = Confirmed Delivery Date -> บวก Payment Term = วันรับเงิน
-- JOIN กับ VBAP: mandt+vbeln+posnr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.vbep') AND type = 'U')
CREATE TABLE sap_stg.vbep (
    mandt           CHAR(3)         NOT NULL,
    vbeln           VARCHAR(10)     NOT NULL,
    posnr           VARCHAR(6)      NOT NULL,
    etenr           VARCHAR(4)      NOT NULL,   -- Schedule Line No

    edatu           DATE            NULL,       -- *** Confirmed Delivery Date ***
    lddat           DATE            NULL,       -- Loading Date
    wmeng           NUMERIC(15,3)   NULL,       -- Confirmed Qty
    bmeng           NUMERIC(15,3)   NULL,       -- Planned Qty

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_vbep PRIMARY KEY (mandt, vbeln, posnr, etenr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbep_vbeln_posnr'
               AND object_id = OBJECT_ID('sap_stg.vbep'))
    CREATE INDEX idx_vbep_vbeln_posnr ON sap_stg.vbep (vbeln, posnr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vbep_edatu'
               AND object_id = OBJECT_ID('sap_stg.vbep'))
    CREATE INDEX idx_vbep_edatu ON sap_stg.vbep (edatu)
GO

-- ------------------------------------------------------------
-- B4: FPLA — Billing Plan Header
-- Module: SD (Contract / Project Billing)
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.fpla') AND type = 'U')
CREATE TABLE sap_stg.fpla (
    mandt           CHAR(3)         NOT NULL,
    fplnr           VARCHAR(10)     NOT NULL,   -- Billing Plan No
    bptyp           CHAR(2)         NULL,       -- 01=Milestone  02=Periodic
    kunnr           VARCHAR(10)     NULL,       -- Customer

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_fpla PRIMARY KEY (mandt, fplnr)
)
GO

-- ------------------------------------------------------------
-- B5: FPLT — Billing Plan Items  *** KEY TABLE ***
-- fkdat = Billing Date -> บวก term = วันรับเงิน
-- JOIN กับ FPLA: mandt+fplnr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.fplt') AND type = 'U')
CREATE TABLE sap_stg.fplt (
    mandt           CHAR(3)         NOT NULL,
    fplnr           VARCHAR(10)     NOT NULL,
    fpltr           VARCHAR(4)      NOT NULL,   -- Line Item

    fkdat           DATE            NULL,       -- *** Billing Date ***
    fakwr           NUMERIC(15,2)   NULL,       -- Billing Value
    waers           CHAR(5)         NULL,       -- Currency
    absta           CHAR(1)         NULL,       -- Settlement Status  <- filter = ''

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_fplt PRIMARY KEY (mandt, fplnr, fpltr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_fplt_fkdat'
               AND object_id = OBJECT_ID('sap_stg.fplt'))
    CREATE INDEX idx_fplt_fkdat ON sap_stg.fplt (fkdat)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_fplt_absta'
               AND object_id = OBJECT_ID('sap_stg.fplt'))
    CREATE INDEX idx_fplt_absta ON sap_stg.fplt (absta)
GO

-- ------------------------------------------------------------
-- B6: VDKXPF — Treasury Financial Transaction Header
-- Module: TRM | JOIN กับ VDKXSF: mandt+rfha
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.vdkxpf') AND type = 'U')
CREATE TABLE sap_stg.vdkxpf (
    mandt           CHAR(3)         NOT NULL,
    rfha            VARCHAR(13)     NOT NULL,   -- Transaction No

    rfhaztyp        VARCHAR(4)      NULL,       -- Activity Type: L=Loan B=Bond
    valut           DATE            NULL,       -- Value Date (Start)
    fanow           NUMERIC(15,2)   NULL,       -- Nominal Amount
    waers           CHAR(5)         NULL,       -- Currency
    rfgeber         VARCHAR(10)     NULL,       -- Counterparty (Bank/Lender)
    laufz           DATE            NULL,       -- Maturity Date

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_vdkxpf PRIMARY KEY (mandt, rfha)
)
GO

-- ------------------------------------------------------------
-- B7: VDKXSF — Treasury Payment Schedule  *** KEY TABLE ***
-- fhaztyp: 1=Drawdown(IN)  2=Repayment(OUT)  3=Interest(OUT)
-- fvdt = วันที่เงินเคลื่อนไหว
-- JOIN กับ VDKXPF: mandt+rfha
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.vdkxsf') AND type = 'U')
CREATE TABLE sap_stg.vdkxsf (
    mandt           CHAR(3)         NOT NULL,
    rfha            VARCHAR(13)     NOT NULL,
    lfdnr           VARCHAR(6)      NOT NULL,   -- Sequential Number

    fhaztyp         CHAR(1)         NULL,       -- *** 1=Drawdown  2=Repayment  3=Interest ***
    fvdt            DATE            NULL,       -- *** Due Date (วันเงินเคลื่อน) ***
    fanow           NUMERIC(15,2)   NULL,       -- Payment Amount
    waers           CHAR(5)         NULL,

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_vdkxsf PRIMARY KEY (mandt, rfha, lfdnr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vdkxsf_type'
               AND object_id = OBJECT_ID('sap_stg.vdkxsf'))
    CREATE INDEX idx_vdkxsf_type ON sap_stg.vdkxsf (rfha, fhaztyp)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_vdkxsf_fvdt'
               AND object_id = OBJECT_ID('sap_stg.vdkxsf'))
    CREATE INDEX idx_vdkxsf_fvdt ON sap_stg.vdkxsf (fvdt)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART C — FORECAST OUTFLOW                              ║
-- ╚══════════════════════════════════════════════════════════╝

-- ------------------------------------------------------------
-- C1: EKKO — Purchase Order Header
-- Module: MM | JOIN กับ EKPO: mandt+ebeln
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.ekko') AND type = 'U')
CREATE TABLE sap_stg.ekko (
    mandt           CHAR(3)         NOT NULL,
    ebeln           VARCHAR(10)     NOT NULL,   -- PO Number

    bstyp           CHAR(1)         NULL,       -- PO Category: F=PO  K=Contract
    lifnr           VARCHAR(10)     NULL,       -- Vendor No
    waers           CHAR(5)         NULL,       -- Currency
    bedat           DATE            NULL,       -- PO Date
    loekz           CHAR(1)         NULL,       -- Delete Flag        <- filter = ''

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_ekko PRIMARY KEY (mandt, ebeln)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_ekko_lifnr'
               AND object_id = OBJECT_ID('sap_stg.ekko'))
    CREATE INDEX idx_ekko_lifnr ON sap_stg.ekko (lifnr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_ekko_loekz'
               AND object_id = OBJECT_ID('sap_stg.ekko'))
    CREATE INDEX idx_ekko_loekz ON sap_stg.ekko (loekz)
GO

-- ------------------------------------------------------------
-- C2: EKPO — Purchase Order Item
-- JOIN กับ EKKO: mandt+ebeln | JOIN กับ EKET: mandt+ebeln+ebelp
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.ekpo') AND type = 'U')
CREATE TABLE sap_stg.ekpo (
    mandt           CHAR(3)         NOT NULL,
    ebeln           VARCHAR(10)     NOT NULL,
    ebelp           VARCHAR(5)      NOT NULL,   -- PO Item

    matnr           VARCHAR(18)     NULL,       -- Material
    txz01           VARCHAR(40)     NULL,       -- Short Text
    netpr           NUMERIC(15,2)   NULL,       -- Net Price (per unit)
    peinh           NUMERIC(5,0)    NULL,       -- Price Unit
    menge           NUMERIC(15,3)   NULL,       -- Order Qty
    meins           VARCHAR(3)      NULL,       -- Unit
    loekz           CHAR(1)         NULL,       -- Delete Flag        <- filter = ''
    elikz           CHAR(1)         NULL,       -- Delivery Complete  <- filter = ''
    kostl           VARCHAR(10)     NULL,       -- Cost Center

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_ekpo PRIMARY KEY (mandt, ebeln, ebelp)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_ekpo_ebeln'
               AND object_id = OBJECT_ID('sap_stg.ekpo'))
    CREATE INDEX idx_ekpo_ebeln ON sap_stg.ekpo (ebeln)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_ekpo_matnr'
               AND object_id = OBJECT_ID('sap_stg.ekpo'))
    CREATE INDEX idx_ekpo_matnr ON sap_stg.ekpo (matnr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_ekpo_loekz'
               AND object_id = OBJECT_ID('sap_stg.ekpo'))
    CREATE INDEX idx_ekpo_loekz ON sap_stg.ekpo (loekz, elikz)
GO

-- ------------------------------------------------------------
-- C3: EKET — PO Delivery Schedule  *** KEY TABLE ***
-- eindt = วันรับของจริง -> บวก Payment Term = วันจ่ายเงิน
-- JOIN กับ EKPO: mandt+ebeln+ebelp
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.eket') AND type = 'U')
CREATE TABLE sap_stg.eket (
    mandt           CHAR(3)         NOT NULL,
    ebeln           VARCHAR(10)     NOT NULL,
    ebelp           VARCHAR(5)      NOT NULL,
    etenr           VARCHAR(4)      NOT NULL,   -- Schedule Line

    eindt           DATE            NULL,       -- *** Delivery Date (วันรับของ) ***
    menge           NUMERIC(15,3)   NULL,       -- Scheduled Qty
    wemng           NUMERIC(15,3)   NULL,       -- GR Qty (received already)

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_eket PRIMARY KEY (mandt, ebeln, ebelp, etenr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_eket_ebeln_ebelp'
               AND object_id = OBJECT_ID('sap_stg.eket'))
    CREATE INDEX idx_eket_ebeln_ebelp ON sap_stg.eket (ebeln, ebelp)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_eket_eindt'
               AND object_id = OBJECT_ID('sap_stg.eket'))
    CREATE INDEX idx_eket_eindt ON sap_stg.eket (eindt)
GO

-- ------------------------------------------------------------
-- C4: EBAN — Purchase Requisition
-- *** FILTER: ebeln = '' หมายถึงยังไม่มี PO (Priority 2) ***
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.eban') AND type = 'U')
CREATE TABLE sap_stg.eban (
    mandt           CHAR(3)         NOT NULL,
    banfn           VARCHAR(10)     NOT NULL,   -- PR Number
    bnfpo           VARCHAR(5)      NOT NULL,   -- PR Item

    lifnr           VARCHAR(10)     NULL,       -- Preferred Vendor
    matnr           VARCHAR(18)     NULL,       -- Material
    txz01           VARCHAR(40)     NULL,       -- Short Text
    menge           NUMERIC(15,3)   NULL,       -- Qty
    meins           VARCHAR(3)      NULL,       -- Unit
    netpr           NUMERIC(15,2)   NULL,       -- Expected Price
    lfdat           DATE            NULL,       -- *** Delivery Date Required ***
    ebeln           VARCHAR(10)     NULL,       -- *** PO No: '' = ยังไม่มี PO ***
    loekz           CHAR(1)         NULL,       -- Delete Flag
    estkz          CHAR(1)         NULL,       -- Source: B=MRP  U=Manual

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_eban PRIMARY KEY (mandt, banfn, bnfpo)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_eban_ebeln'
               AND object_id = OBJECT_ID('sap_stg.eban'))
    CREATE INDEX idx_eban_ebeln ON sap_stg.eban (ebeln)    -- filter: ebeln = ''
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_eban_lfdat'
               AND object_id = OBJECT_ID('sap_stg.eban'))
    CREATE INDEX idx_eban_lfdat ON sap_stg.eban (lfdat)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_eban_lifnr'
               AND object_id = OBJECT_ID('sap_stg.eban'))
    CREATE INDEX idx_eban_lifnr ON sap_stg.eban (lifnr)
GO

-- ------------------------------------------------------------
-- C5: PLAF — MRP Planned Orders
-- *** FILTER: kzeba='' AND kzebi='' (ยังไม่มี PR/PO = Priority 3) ***
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.plaf') AND type = 'U')
CREATE TABLE sap_stg.plaf (
    mandt           CHAR(3)         NOT NULL,
    plnum           VARCHAR(10)     NOT NULL,   -- Planned Order No

    matnr           VARCHAR(18)     NULL,       -- Material
    werks           VARCHAR(4)      NULL,       -- Plant
    psmng           NUMERIC(15,3)   NULL,       -- Order Qty
    meins           VARCHAR(3)      NULL,       -- Unit
    pedtr           DATE            NULL,       -- *** End Date (due) ***
    psttr           DATE            NULL,       -- Start Date
    lzein           INT             NULL,       -- Lead Time (days)

    -- *** De-duplication flags ***
    kzeba           CHAR(1)         NULL,       -- 'X' = มี PR แล้ว  -> ข้ามแถวนี้
    kzebi           CHAR(1)         NULL,       -- 'X' = มี PO แล้ว  -> ข้ามแถวนี้
    kzear           CHAR(1)         NULL,       -- Firmed/Fixed
    statu           CHAR(1)         NULL,       -- Status: 'D'=Deleted -> filter <> 'D'

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_plaf PRIMARY KEY (mandt, plnum)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_plaf_flags'
               AND object_id = OBJECT_ID('sap_stg.plaf'))
    CREATE INDEX idx_plaf_flags ON sap_stg.plaf (kzeba, kzebi, statu)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_plaf_pedtr'
               AND object_id = OBJECT_ID('sap_stg.plaf'))
    CREATE INDEX idx_plaf_pedtr ON sap_stg.plaf (pedtr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_plaf_matnr'
               AND object_id = OBJECT_ID('sap_stg.plaf'))
    CREATE INDEX idx_plaf_matnr ON sap_stg.plaf (matnr, werks)
GO

-- ------------------------------------------------------------
-- C6: MDTB — MRP Table / MD04 Snapshot  [ALTERNATIVE]
-- De-duplicate อัตโนมัติ: PO > PR > PlannedOrder
-- bstyp: BA=PlannedOrder  BB=PR  NB=PO
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.mdtb') AND type = 'U')
CREATE TABLE sap_stg.mdtb (
    mandt           CHAR(3)         NOT NULL,
    matnr           VARCHAR(18)     NOT NULL,
    werks           VARCHAR(4)      NOT NULL,
    lfdnr           VARCHAR(6)      NOT NULL,   -- Sequential

    bstyp           VARCHAR(2)      NULL,       -- BA=PlannedOrder  BB=PR  NB=PO
    pdatv           DATE            NULL,       -- *** Date (วันที่คาดว่าจะเกิด) ***
    bstmg           NUMERIC(15,3)   NULL,       -- Qty
    meins           VARCHAR(3)      NULL,
    plnum           VARCHAR(10)     NULL,       -- Planned Order ref
    banfn           VARCHAR(10)     NULL,       -- PR ref
    ebeln           VARCHAR(10)     NULL,       -- PO ref

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_mdtb PRIMARY KEY (mandt, matnr, werks, lfdnr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_mdtb_bstyp'
               AND object_id = OBJECT_ID('sap_stg.mdtb'))
    CREATE INDEX idx_mdtb_bstyp ON sap_stg.mdtb (bstyp, pdatv)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_mdtb_matnr'
               AND object_id = OBJECT_ID('sap_stg.mdtb'))
    CREATE INDEX idx_mdtb_matnr ON sap_stg.mdtb (matnr, werks)
GO

-- ------------------------------------------------------------
-- C7: PA0008 — HR Basic Pay
-- Module: HR-PA | JOIN กับ PA0001: mandt+pernr
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.pa0008') AND type = 'U')
CREATE TABLE sap_stg.pa0008 (
    mandt           CHAR(3)         NOT NULL,
    pernr           VARCHAR(8)      NOT NULL,   -- Employee No
    begda           DATE            NOT NULL,   -- Valid From
    endda           DATE            NULL,       -- Valid To  <- filter >= TODAY

    trfgr           VARCHAR(8)      NULL,       -- Pay Grade
    trfst           VARCHAR(2)      NULL,       -- Pay Step

    -- Wage Types (เลือกเฉพาะที่ใช้จริง)
    lga01 VARCHAR(4) NULL, bet01 NUMERIC(12,2) NULL,
    lga02 VARCHAR(4) NULL, bet02 NUMERIC(12,2) NULL,
    lga03 VARCHAR(4) NULL, bet03 NUMERIC(12,2) NULL,
    lga04 VARCHAR(4) NULL, bet04 NUMERIC(12,2) NULL,
    lga05 VARCHAR(4) NULL, bet05 NUMERIC(12,2) NULL,

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_pa0008 PRIMARY KEY (mandt, pernr, begda)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_pa0008_endda'
               AND object_id = OBJECT_ID('sap_stg.pa0008'))
    CREATE INDEX idx_pa0008_endda ON sap_stg.pa0008 (endda)
GO

-- ------------------------------------------------------------
-- C8: PA0001 — HR Organizational Assignment
-- ใช้: หา Cost Center ของพนักงาน -> map CFOO3
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.pa0001') AND type = 'U')
CREATE TABLE sap_stg.pa0001 (
    mandt           CHAR(3)         NOT NULL,
    pernr           VARCHAR(8)      NOT NULL,
    begda           DATE            NOT NULL,
    endda           DATE            NULL,

    kostl           VARCHAR(10)     NULL,       -- Cost Center  -> CFOO3
    werks           VARCHAR(4)      NULL,       -- Plant
    btrtl           VARCHAR(4)      NULL,       -- Personnel Subarea
    orgeh           VARCHAR(8)      NULL,       -- Org Unit

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_pa0001 PRIMARY KEY (mandt, pernr, begda)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_pa0001_pernr'
               AND object_id = OBJECT_ID('sap_stg.pa0001'))
    CREATE INDEX idx_pa0001_pernr ON sap_stg.pa0001 (pernr)
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_pa0001_kostl'
               AND object_id = OBJECT_ID('sap_stg.pa0001'))
    CREATE INDEX idx_pa0001_kostl ON sap_stg.pa0001 (kostl)
GO

-- ------------------------------------------------------------
-- C9: COSP — Cost Center Primary Cost Totals
-- Module: CO | wrttp='01' = Plan (Budget) | wrttp='04' = Actual
-- ใช้: Overhead Budget Forecast -> CFOO7
-- ------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.cosp') AND type = 'U')
CREATE TABLE sap_stg.cosp (
    mandt           CHAR(3)         NOT NULL,
    kokrs           VARCHAR(4)      NOT NULL,   -- Controlling Area
    objnr           VARCHAR(22)     NOT NULL,   -- Object No (KS{bukrs}{kostl})
    gjahr           CHAR(4)         NOT NULL,   -- Fiscal Year
    wrttp           CHAR(2)         NOT NULL,   -- Value Type: '01'=Plan  '04'=Actual
    versn           VARCHAR(3)      NOT NULL,   -- Plan Version ('000'=Official)
    kstar           VARCHAR(10)     NOT NULL,   -- Cost Element

    -- Period amounts: Period 1=Jan ... 12=Dec
    wkg001 NUMERIC(15,2) DEFAULT 0,  -- Jan
    wkg002 NUMERIC(15,2) DEFAULT 0,  -- Feb
    wkg003 NUMERIC(15,2) DEFAULT 0,  -- Mar
    wkg004 NUMERIC(15,2) DEFAULT 0,  -- Apr
    wkg005 NUMERIC(15,2) DEFAULT 0,  -- May
    wkg006 NUMERIC(15,2) DEFAULT 0,  -- Jun
    wkg007 NUMERIC(15,2) DEFAULT 0,  -- Jul
    wkg008 NUMERIC(15,2) DEFAULT 0,  -- Aug
    wkg009 NUMERIC(15,2) DEFAULT 0,  -- Sep
    wkg010 NUMERIC(15,2) DEFAULT 0,  -- Oct
    wkg011 NUMERIC(15,2) DEFAULT 0,  -- Nov
    wkg012 NUMERIC(15,2) DEFAULT 0,  -- Dec

    extracted_at    DATETIME2       DEFAULT GETDATE(),
    load_batch_id   VARCHAR(50)     NULL,
    is_deleted      BIT             DEFAULT 0,

    CONSTRAINT pk_cosp PRIMARY KEY (mandt, kokrs, objnr, gjahr, wrttp, versn, kstar)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_cosp_plan'
               AND object_id = OBJECT_ID('sap_stg.cosp'))
    CREATE INDEX idx_cosp_plan ON sap_stg.cosp (kokrs, gjahr, wrttp, versn)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART D — PARTNER MASTER                                ║
-- ╚══════════════════════════════════════════════════════════╝

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.kna1') AND type = 'U')
CREATE TABLE sap_stg.kna1 (
    mandt  CHAR(3)      NOT NULL,
    kunnr  VARCHAR(10)  NOT NULL,   -- Customer No
    name1  VARCHAR(35)  NULL,       -- Name
    land1  VARCHAR(3)   NULL,       -- Country
    waers  CHAR(5)      NULL,       -- Currency
    stras  VARCHAR(35)  NULL,
    ort01  VARCHAR(35)  NULL,
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_kna1 PRIMARY KEY (mandt, kunnr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.knb1') AND type = 'U')
CREATE TABLE sap_stg.knb1 (
    mandt  CHAR(3)      NOT NULL,
    kunnr  VARCHAR(10)  NOT NULL,
    bukrs  CHAR(4)      NOT NULL,   -- Company Code
    zterm  VARCHAR(4)   NULL,       -- *** Payment Terms Code ***
    zwels  VARCHAR(10)  NULL,       -- Payment Methods
    akont  VARCHAR(10)  NULL,       -- Reconciliation Account
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_knb1 PRIMARY KEY (mandt, kunnr, bukrs)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.lfa1') AND type = 'U')
CREATE TABLE sap_stg.lfa1 (
    mandt  CHAR(3)      NOT NULL,
    lifnr  VARCHAR(10)  NOT NULL,   -- Vendor No
    name1  VARCHAR(35)  NULL,
    land1  VARCHAR(3)   NULL,
    waers  CHAR(5)      NULL,
    stras  VARCHAR(35)  NULL,
    ort01  VARCHAR(35)  NULL,
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_lfa1 PRIMARY KEY (mandt, lifnr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.lfb1') AND type = 'U')
CREATE TABLE sap_stg.lfb1 (
    mandt  CHAR(3)      NOT NULL,
    lifnr  VARCHAR(10)  NOT NULL,
    bukrs  CHAR(4)      NOT NULL,
    zterm  VARCHAR(4)   NULL,       -- *** Payment Terms Code ***
    zwels  VARCHAR(10)  NULL,
    akont  VARCHAR(10)  NULL,
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_lfb1 PRIMARY KEY (mandt, lifnr, bukrs)
)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART E — PAYMENT TERMS                                 ║
-- ╚══════════════════════════════════════════════════════════╝

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.t052') AND type = 'U')
CREATE TABLE sap_stg.t052 (
    mandt  CHAR(3)     NOT NULL,
    zterm  VARCHAR(4)  NOT NULL,    -- Payment Term Code
    ztagg  INT         NULL,        -- Day Limit
    zbd1t  INT         NULL,        -- Discount Days 1
    zbd2t  INT         NULL,        -- Discount Days 2
    zbd3t  INT         NULL,        -- *** Net Payment Days ***
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_t052 PRIMARY KEY (mandt, zterm)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.t052u') AND type = 'U')
CREATE TABLE sap_stg.t052u (
    mandt  CHAR(3)     NOT NULL,
    zterm  VARCHAR(4)  NOT NULL,
    spras  CHAR(1)     NOT NULL,    -- Language: T=Thai  E=English
    text1  VARCHAR(50) NULL,        -- Description
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_t052u PRIMARY KEY (mandt, zterm, spras)
)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART F — GL ACCOUNT MAPPING                            ║
-- ╚══════════════════════════════════════════════════════════╝

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.ska1') AND type = 'U')
CREATE TABLE sap_stg.ska1 (
    mandt  CHAR(3)      NOT NULL,
    ktopl  VARCHAR(4)   NOT NULL,   -- Chart of Accounts
    saknr  VARCHAR(10)  NOT NULL,   -- GL Account No
    ktoks  VARCHAR(4)   NULL,       -- Account Group
    xbilk  CHAR(1)      NULL,       -- Balance Sheet flag
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_ska1 PRIMARY KEY (mandt, ktopl, saknr)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.skat') AND type = 'U')
CREATE TABLE sap_stg.skat (
    mandt  CHAR(3)      NOT NULL,
    ktopl  VARCHAR(4)   NOT NULL,
    saknr  VARCHAR(10)  NOT NULL,
    spras  CHAR(1)      NOT NULL,   -- Language
    txt20  VARCHAR(20)  NULL,       -- Short Text
    txt50  VARCHAR(50)  NULL,       -- Long Text
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_skat PRIMARY KEY (mandt, ktopl, saknr, spras)
)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  PART H — CURRENCY                                      ║
-- ╚══════════════════════════════════════════════════════════╝

IF NOT EXISTS (SELECT 1 FROM sys.objects
               WHERE object_id = OBJECT_ID(N'sap_stg.tcurr') AND type = 'U')
CREATE TABLE sap_stg.tcurr (
    mandt  CHAR(3)       NOT NULL,
    kurst  VARCHAR(4)    NOT NULL,   -- Rate Type: M=Average  B=Buying  G=Selling
    fcurr  CHAR(5)       NOT NULL,   -- From Currency (USD/EUR/JPY)
    tcurr  CHAR(5)       NOT NULL,   -- To Currency   (THB)
    gdatu  DATE          NOT NULL,   -- Valid Date (ใช้ค่าล่าสุดที่ <= cashflow_date)
    ukurs  NUMERIC(9,5)  NULL,       -- *** Exchange Rate ***
    ffact  NUMERIC(9,5)  NULL,       -- From Factor
    tfact  NUMERIC(9,5)  NULL,       -- To Factor
    extracted_at DATETIME2 DEFAULT GETDATE(), load_batch_id VARCHAR(50) NULL, is_deleted BIT DEFAULT 0,
    CONSTRAINT pk_tcurr PRIMARY KEY (mandt, kurst, fcurr, tcurr, gdatu)
)
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_tcurr_lookup'
               AND object_id = OBJECT_ID('sap_stg.tcurr'))
    CREATE INDEX idx_tcurr_lookup ON sap_stg.tcurr (kurst, fcurr, tcurr, gdatu DESC)
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  VIEWS — De-duplicated & Joined                         ║
-- ╚══════════════════════════════════════════════════════════╝

-- ------------------------------------------------------------
-- VIEW A: vw_actual_cashflow
-- BKPF + BSEG -> ข้อมูลที่ Post แล้ว (Actual)
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_actual_cashflow', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_actual_cashflow
GO
CREATE VIEW sap_stg.vw_actual_cashflow AS
SELECT
    k.bukrs,
    k.belnr,
    k.gjahr,
    k.budat                                                     AS cashflow_date,
    k.blart                                                     AS doc_type,
    s.buzei,
    s.koart                                                     AS account_type,
    COALESCE(NULLIF(s.kunnr,''), NULLIF(s.lifnr,''))           AS partner_no,
    s.hkont                                                     AS gl_account,
    CASE s.shkzg
        WHEN 'S' THEN  s.dmbtr
        WHEN 'H' THEN -s.dmbtr
    END                                                         AS amount_local,
    s.wrbtr                                                     AS amount_doc_cur,
    k.waers                                                     AS currency
FROM sap_stg.bkpf k
JOIN sap_stg.bseg s
    ON  s.mandt = k.mandt
    AND s.bukrs = k.bukrs
    AND s.belnr = k.belnr
    AND s.gjahr = k.gjahr
WHERE k.bukrs  = '1000'
  AND k.blart  IN ('DZ','KZ','ZP','SA','AB')
  AND (k.stblg IS NULL OR k.stblg = '')
  AND s.koart  IN ('D','K','S')
  AND s.dmbtr  <> 0
GO

-- ------------------------------------------------------------
-- VIEW B: vw_forecast_sales_order
-- VBAK + VBAP + VBEP -> Sales Order Inflow (CFOI1)
-- edatu = Confirmed Delivery Date
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_forecast_sales_order', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_forecast_sales_order
GO
CREATE VIEW sap_stg.vw_forecast_sales_order AS
SELECT
    k.vbeln                                         AS sales_order_no,
    k.kunnr                                         AS customer_no,
    p.posnr                                         AS item_no,
    p.matnr,
    e.etenr                                         AS schedule_line,
    e.edatu                                         AS delivery_date,   -- *** วันส่งมอบจริง ***
    e.wmeng                                         AS confirmed_qty,
    CASE WHEN ISNULL(p.kwmeng,0) > 0
         THEN p.netwr / p.kwmeng * e.wmeng
         ELSE 0
    END                                             AS forecast_amount,
    k.waers                                         AS currency
FROM sap_stg.vbak k
JOIN sap_stg.vbap p ON p.mandt = k.mandt AND p.vbeln = k.vbeln
JOIN sap_stg.vbep e ON e.mandt = p.mandt AND e.vbeln = p.vbeln AND e.posnr = p.posnr
WHERE k.vbtyp  = 'C'
  AND (p.abgru IS NULL OR p.abgru = '')
  AND e.wmeng  > 0
  AND e.edatu  >= CAST(GETDATE() AS DATE)
GO

-- ------------------------------------------------------------
-- VIEW C: vw_forecast_po_open
-- PO ที่ยังค้างส่ง -> Priority 1 (Committed ที่สุด)
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_forecast_po_open', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_forecast_po_open
GO
CREATE VIEW sap_stg.vw_forecast_po_open AS
SELECT
    'PO'                                        AS source,
    k.ebeln                                     AS ref_no,
    k.lifnr                                     AS vendor_no,
    p.matnr,
    e.eindt                                     AS due_date,        -- *** วันรับของ ***
    (e.menge - ISNULL(e.wemng,0))              AS open_qty,
    p.meins,
    (e.menge - ISNULL(e.wemng,0)) * p.netpr   AS forecast_amount,
    k.waers                                     AS currency
FROM sap_stg.ekko k
JOIN sap_stg.ekpo p ON p.mandt = k.mandt AND p.ebeln = k.ebeln
JOIN sap_stg.eket e ON e.mandt = p.mandt AND e.ebeln = p.ebeln AND e.ebelp = p.ebelp
WHERE (k.loekz IS NULL OR k.loekz = '')
  AND (p.loekz IS NULL OR p.loekz = '')
  AND (p.elikz IS NULL OR p.elikz = '')
  AND e.eindt >= CAST(GETDATE() AS DATE)
  AND (e.menge - ISNULL(e.wemng,0)) > 0
GO

-- ------------------------------------------------------------
-- VIEW D: vw_forecast_pr_open
-- PR ที่ยังไม่มี PO -> Priority 2
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_forecast_pr_open', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_forecast_pr_open
GO
CREATE VIEW sap_stg.vw_forecast_pr_open AS
SELECT
    'PR'                        AS source,
    r.banfn                     AS ref_no,
    r.lifnr                     AS vendor_no,
    r.matnr,
    r.lfdat                     AS due_date,
    r.menge                     AS open_qty,
    r.meins,
    r.menge * r.netpr           AS forecast_amount,
    'THB'                       AS currency
FROM sap_stg.eban r
WHERE (r.ebeln IS NULL OR r.ebeln = '')    -- *** ยังไม่มี PO ***
  AND (r.loekz IS NULL OR r.loekz = '')
  AND r.lfdat >= CAST(GETDATE() AS DATE)
  AND r.menge  > 0
GO

-- ------------------------------------------------------------
-- VIEW E: vw_forecast_mrp_open
-- Planned Orders ที่ยังไม่มี PR/PO -> Priority 3
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_forecast_mrp_open', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_forecast_mrp_open
GO
CREATE VIEW sap_stg.vw_forecast_mrp_open AS
SELECT
    'MRP'                           AS source,
    p.plnum                         AS ref_no,
    CAST(NULL AS VARCHAR(10))       AS vendor_no,
    p.matnr,
    p.pedtr                         AS due_date,
    p.psmng                         AS open_qty,
    p.meins,
    CAST(NULL AS NUMERIC(15,2))     AS forecast_amount,
    'THB'                           AS currency
FROM sap_stg.plaf p
WHERE (p.kzeba IS NULL OR p.kzeba = '')    -- *** ยังไม่มี PR ***
  AND (p.kzebi IS NULL OR p.kzebi = '')    -- *** ยังไม่มี PO ***
  AND (p.statu IS NULL OR p.statu <> 'D')
  AND p.pedtr >= CAST(GETDATE() AS DATE)
  AND p.psmng  > 0
GO

-- ------------------------------------------------------------
-- VIEW F: vw_forecast_outflow_deduped
-- UNION 3 Layers -> ไม่มีข้อมูลซ้ำ
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_forecast_outflow_deduped', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_forecast_outflow_deduped
GO
CREATE VIEW sap_stg.vw_forecast_outflow_deduped AS
SELECT * FROM sap_stg.vw_forecast_po_open    -- Priority 1
UNION ALL
SELECT * FROM sap_stg.vw_forecast_pr_open    -- Priority 2 (ไม่มี PO)
UNION ALL
SELECT * FROM sap_stg.vw_forecast_mrp_open   -- Priority 3 (ไม่มี PR/PO)
GO

-- ------------------------------------------------------------
-- VIEW G: vw_partner_payment_terms
-- Customer + Vendor + Payment Terms รวมกัน
-- ------------------------------------------------------------
IF OBJECT_ID('sap_stg.vw_partner_payment_terms', 'V') IS NOT NULL
    DROP VIEW sap_stg.vw_partner_payment_terms
GO
CREATE VIEW sap_stg.vw_partner_payment_terms AS
SELECT
    a.kunnr  AS partner_no,
    a.name1  AS partner_name,
    'C'      AS partner_type,
    a.land1,
    a.waers  AS currency,
    b.zterm  AS payment_term_code,
    t.zbd3t  AS net_days,           -- *** Net payment days ***
    u.text1  AS payment_term_desc
FROM sap_stg.kna1 a
JOIN sap_stg.knb1 b ON b.mandt=a.mandt AND b.kunnr=a.kunnr AND b.bukrs='1000'
LEFT JOIN sap_stg.t052  t ON t.mandt=b.mandt AND t.zterm=b.zterm
LEFT JOIN sap_stg.t052u u ON u.mandt=t.mandt AND u.zterm=t.zterm AND u.spras='T'

UNION ALL

SELECT
    a.lifnr, a.name1, 'V',
    a.land1, a.waers,
    b.zterm,
    t.zbd3t,
    u.text1
FROM sap_stg.lfa1 a
JOIN sap_stg.lfb1 b ON b.mandt=a.mandt AND b.lifnr=a.lifnr AND b.bukrs='1000'
LEFT JOIN sap_stg.t052  t ON t.mandt=b.mandt AND t.zterm=b.zterm
LEFT JOIN sap_stg.t052u u ON u.mandt=t.mandt AND u.zterm=t.zterm AND u.spras='T'
GO

-- ╔══════════════════════════════════════════════════════════╗
-- ║  FUNCTION — get_exchange_rate                           ║
-- ╚══════════════════════════════════════════════════════════╝

IF OBJECT_ID('sap_stg.get_exchange_rate', 'FN') IS NOT NULL
    DROP FUNCTION sap_stg.get_exchange_rate
GO
CREATE FUNCTION sap_stg.get_exchange_rate (
    @from_cur   CHAR(5),
    @to_cur     CHAR(5),
    @rate_date  DATE,
    @rate_type  VARCHAR(4) = 'M'
)
RETURNS NUMERIC(9,5)
AS
BEGIN
    DECLARE @rate NUMERIC(9,5)
    SELECT TOP 1 @rate = ukurs
    FROM sap_stg.tcurr
    WHERE kurst = @rate_type
      AND fcurr = @from_cur
      AND tcurr = @to_cur
      AND gdatu <= @rate_date
    ORDER BY gdatu DESC
    RETURN @rate
END
GO
-- ใช้งาน: SELECT sap_stg.get_exchange_rate('USD','THB','2026-05-16', DEFAULT)

-- ============================================================
-- SUMMARY
-- ============================================================
-- Tables (22):
--   Actual    : bkpf, bseg, febep
--   FC Inflow : vbak, vbap, vbep*, fpla, fplt*, vdkxpf, vdkxsf*
--   FC Outflow: ekko, ekpo, eket*, eban*, plaf*, mdtb, pa0008, pa0001, cosp
--   Master    : kna1, knb1, lfa1, lfb1, t052, t052u, ska1, skat, tcurr
--
-- Views (7):
--   vw_actual_cashflow
--   vw_forecast_sales_order
--   vw_forecast_po_open      <- Priority 1
--   vw_forecast_pr_open      <- Priority 2 (ebeln = '')
--   vw_forecast_mrp_open     <- Priority 3 (kzeba='' AND kzebi='')
--   vw_forecast_outflow_deduped  <- UNION 3 layers (no duplicates)
--   vw_partner_payment_terms
--
-- Function (1):
--   get_exchange_rate(@from, @to, @date, @type)
--
-- * = Key table with de-duplication / date fields
-- ============================================================
