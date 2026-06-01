-- ไฟล์นี้เป็นเพียงข้อมูลอ้างอิง
-- Database cashflowdev ถูกสร้างโดย Docker environment variable POSTGRES_DB=cashflowdev อัตโนมัติ
-- ไม่จำเป็นต้องรันไฟล์นี้แยกต่างหาก

-- หากต้องการสร้าง database บน server อื่น (เช่น MSSQL prod) ให้ใช้คำสั่งนี้:
-- CREATE DATABASE cashflowdev;
-- \c cashflowdev

SELECT current_database() AS database_name, version() AS pg_version;
