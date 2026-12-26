-- =========================================================
-- NANG CAP CO SO DU LIEU DANG DUNG: THEM QUYEN BAN GIAM HIEU VA TRANG THAI DA THAM DINH
-- Chay mot lan truoc khi khoi dong lai back-end. Chay lai lan nua khong sao.
-- Co so du lieu tao moi bang CSDL.sql da co san.
-- =========================================================

USE QuanLyCongChuc;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Roles WHERE RoleCode = 'BOARD')
    INSERT INTO dbo.Roles (RoleCode, RoleName, Description)
    VALUES ('BOARD', N'Ban Giám hiệu', N'Phê duyệt kết quả đánh giá, xếp loại trưởng đơn vị, xem hồ sơ toàn cơ quan');
GO

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_StaffEvaluations_Status')
    ALTER TABLE dbo.StaffEvaluations DROP CONSTRAINT CK_StaffEvaluations_Status;
GO

ALTER TABLE dbo.StaffEvaluations ADD CONSTRAINT CK_StaffEvaluations_Status
    CHECK (Status IN (N'DRAFT', N'SUBMITTED', N'REVIEWED', N'REJECTED', N'APPROVED'));
GO
