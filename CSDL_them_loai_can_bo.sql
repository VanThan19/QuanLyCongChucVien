-- =========================================================
-- NANG CAP CO SO DU LIEU DANG DUNG: THEM MUC CONG CHUC / VIEN CHUC VAO HO SO
-- Chay mot lan truoc khi khoi dong lai back-end. Chay lai lan nua khong sao.
-- Co so du lieu tao moi bang CSDL.sql da co san cot nay.
-- =========================================================

USE QuanLyCongChuc;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'StaffCategory') IS NULL
    ALTER TABLE dbo.EmployeeProfiles
        ADD StaffCategory NVARCHAR(20) NULL
            CONSTRAINT CK_EmployeeProfiles_StaffCategory
            CHECK (StaffCategory IN (N'CONG_CHUC', N'VIEN_CHUC'));
GO

-- Ma bat dau bang "V." la ma chuc danh nghe nghiep, chi vien chuc moi co
UPDATE dbo.EmployeeProfiles
SET StaffCategory = N'VIEN_CHUC'
WHERE StaffCategory IS NULL AND RankCode LIKE N'V.%';
GO

-- Nhung ho so con lai can Phong TCCB chon tren web (nut Sua ho so)
SELECT EmployeeId, EmployeeCode, BirthName, CurrentPosition, CivilServiceRank, RankCode
FROM dbo.EmployeeProfiles
WHERE StaffCategory IS NULL AND IsDeleted = 0
ORDER BY EmployeeCode;
GO
