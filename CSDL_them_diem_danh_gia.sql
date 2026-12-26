-- =========================================================
-- NANG CAP CO SO DU LIEU DANG DUNG: THEM DIEM DANH GIA XEP LOAI (THANG 100)
-- Chay mot lan truoc khi khoi dong lai back-end. Chay lai lan nua khong sao.
-- Co so du lieu tao moi bang CSDL.sql da co san hai cot nay.
-- =========================================================

USE QuanLyCongChuc;
GO

IF COL_LENGTH(N'dbo.StaffEvaluations', N'GeneralScore') IS NULL
    ALTER TABLE dbo.StaffEvaluations ADD GeneralScore DECIMAL(5,2) NULL;
GO

IF COL_LENGTH(N'dbo.StaffEvaluations', N'ResultScore') IS NULL
    ALTER TABLE dbo.StaffEvaluations ADD ResultScore DECIMAL(5,2) NULL;
GO
