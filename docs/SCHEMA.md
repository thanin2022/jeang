# โครงสร้างฐานข้อมูล Cashflow Intelligence Platform

## ภาพรวม
- **Database:** cashflowdev (PostgreSQL 16)
- **จำนวนตาราง:** 61 ตาราง (raw=44, map=4, cf=4, aud=5, rpt=4)
- **ขนาดข้อมูลประมาณ:** ~150MB หลัง seed

## ข้อตกลงการตั้งชื่อ Prefix

| Prefix | ความหมาย | จำนวน |
|---|---|---|
| `raw_*` | สำเนาข้อมูลดิบจาก SAP ECC (ไม่แก้ไข) | 44 |
| `map_*` | ข้อมูลอ้างอิงและ Mapping Rules (บำรุงรักษาโดย CFO team) | 4 |
| `cf_*` | Canonical Cashflow Model (Business Layer) | 4 |
| `aud_*` | Audit Trail และ Reconciliation | 5 |
| `rpt_*` | Pre-aggregated สำหรับ Dashboard | 4 |

---

## กลุ่ม A — Master Data (14 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_kna1 | KNA1 | kunnr | รายวัน | ~500 rows |
| raw_knb1 | KNB1 | kunnr+bukrs | รายวัน | ~500 rows |
| raw_knvv | KNVV | kunnr+vkorg+vtweg+spart | รายวัน | ~650 rows |
| raw_lfa1 | LFA1 | lifnr | รายวัน | ~300 rows |
| raw_lfb1 | LFB1 | lifnr+bukrs | รายวัน | ~300 rows |
| raw_lfm1 | LFM1 | lifnr+ekorg | รายวัน | ~350 rows |
| raw_mara | MARA | matnr | รายวัน | ~1,500 rows |
| raw_marc | MARC | matnr+werks | รายวัน | ~2,500 rows |
| raw_mbew | MBEW | matnr+bwkey+bwtar | รายวัน | ~2,500 rows |
| raw_ska1 | SKA1 | ktopl+saknr | รายสัปดาห์ | ~80 rows |
| raw_skat | SKAT | spras+ktopl+saknr | รายสัปดาห์ | ~160 rows |
| raw_t001 | T001 | bukrs | รายเดือน | 1 row |
| raw_t052 | T052 | zterm | รายเดือน | ~8 rows |
| raw_tcurr | TCURR | kurst+fcurr+tcurr+gdatu | รายวัน | ~150 rows |

## กลุ่ม B — FI Actual (8 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_bkpf | BKPF | bukrs+belnr+gjahr | รายวัน | ~5,000 rows/เดือน |
| raw_bseg | BSEG | bukrs+belnr+gjahr+buzei | รายวัน | ~15,000 rows/เดือน |
| raw_bsid | BSID | bukrs+kunnr+umskz+zuonr+gjahr+belnr+buzei | รายวัน | ~1,000-2,000 rows |
| raw_bsad | BSAD | bukrs+kunnr+augdt+augbl+gjahr+belnr+buzei | รายวัน | ~4,000 rows/เดือน |
| raw_bsik | BSIK | bukrs+lifnr+umskz+zuonr+gjahr+belnr+buzei | รายวัน | ~500-1,500 rows |
| raw_bsak | BSAK | bukrs+lifnr+augdt+augbl+gjahr+belnr+buzei | รายวัน | ~3,500 rows/เดือน |
| raw_febko | FEBKO | kukey | รายวัน | ~300 rows/เดือน |
| raw_febep | FEBEP | kukey+esnum | รายวัน | ~2,500 rows/เดือน |

## กลุ่ม C1 — Sales Orders (6 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_vbak | VBAK | vbeln | รายวัน | ~2,500 rows |
| raw_vbap | VBAP | vbeln+posnr | รายวัน | ~5,000 rows |
| raw_vbep | VBEP | vbeln+posnr+etenr | รายวัน | ~7,000 rows |
| raw_vbkd | VBKD | vbeln+posnr | รายวัน | ~4,000 rows |
| raw_vbrk | VBRK | vbeln | รายวัน | ~2,000 rows |
| raw_vbrp | VBRP | vbeln+posnr | รายวัน | ~4,000 rows |

## กลุ่ม C2 — Purchase Orders (5 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_ekko | EKKO | ebeln | รายวัน | ~1,500 rows |
| raw_ekpo | EKPO | ebeln+ebelp | รายวัน | ~3,000 rows |
| raw_eket | EKET | ebeln+ebelp+etenr | รายวัน | ~3,000 rows |
| raw_eina | EINA | infnr | รายสัปดาห์ | ~800 rows |
| raw_eine | EINE | infnr+ekorg+esokz+werks | รายสัปดาห์ | ~800 rows |

## กลุ่ม C3 — MRP & Production (5 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_plaf | PLAF | plnum | ทุก MRP run | ~2,000 rows |
| raw_mdtb | MDTB | dbtnr (synthetic) | ทุก MRP run | ~8,000 rows |
| raw_resb | RESB | rsnum+rspos | รายวัน | ~3,000 rows |
| raw_aufk | AUFK | aufnr | รายวัน | ~1,500 rows |
| raw_afko | AFKO | aufnr | รายวัน | ~1,500 rows |

## กลุ่ม C4 — Budget (2 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_bpja | BPJA | kokrs+objnr+gjahr+versn+wrttp+ktosl | รายเดือน | ~2,000 rows |
| raw_cosp | COSP | lfdnr (synthetic) | รายวัน | ~2,000 rows |

## กลุ่ม C5 — Shipment & Cost (4 ตาราง)

| ตาราง | ที่มา SAP | Primary Key | อัพเดตความถี่ | ขนาดประมาณ |
|---|---|---|---|---|
| raw_vttk | VTTK | tknum | รายวัน | ~800 rows |
| raw_vfkk | VFKK | frbnr+frpos | รายวัน | ~800 rows |
| raw_keko | KEKO | kalnr | รายเดือน | ~1,200 rows |
| raw_keph | KEPH | kalnr+tvers+lfdnr | รายเดือน | ~3,600 rows |

---

## Canonical Cashflow Model (cf_*)

| ตาราง | วัตถุประสงค์ |
|---|---|
| cf_cashflow_actual | ข้อมูล Cashflow จริงจาก BSEG/FEBEP |
| cf_cashflow_forecast | การพยากรณ์จาก SO/PO/Open AR/AP |
| cf_cashflow_scenario | นิยาม Scenario (BASE/OPTIMISTIC/PESSIMISTIC) |
| cf_forecast_override | การปรับแก้ Forecast ด้วยมือโดย CFO |

## Audit (aud_*)

| ตาราง | วัตถุประสงค์ |
|---|---|
| aud_etl_run_log | บันทึกการรัน ETL แต่ละครั้ง |
| aud_reconciliation_result | ผลการ Reconcile ระหว่าง Layer |
| aud_user_activity | บันทึกกิจกรรมผู้ใช้ |
| aud_mapping_change_log | การเปลี่ยนแปลง GL Mapping |
| aud_unmapped_gl_log | GL Account ที่ยังไม่ได้ Map |

## Reporting (rpt_*)

| ตาราง | วัตถุประสงค์ |
|---|---|
| rpt_dashboard_summary | สรุปรายวันสำหรับ Dashboard |
| rpt_monthly_matrix | เมทริกซ์ Actual vs Forecast vs Budget |
| rpt_liquidity_kpi | KPI สภาพคล่องรายวัน |
| rpt_waterfall_data | ข้อมูล Waterfall Chart |
