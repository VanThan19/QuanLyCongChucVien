-- =========================================================
-- NANG CAP CO SO DU LIEU DANG DUNG: THEM THONG TIN NGHI HUU, THOI VIEC
-- Chay mot lan truoc khi khoi dong lai back-end. Chay lai lan nua khong sao.
-- Co so du lieu tao moi bang CSDL.sql da co san ba cot nay.
-- =========================================================

USE QuanLyCongChuc;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveType') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveType NVARCHAR(20) NULL;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveDate') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveDate DATE NULL;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveDecisionNumber') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveDecisionNumber NVARCHAR(100) NULL;
GO
