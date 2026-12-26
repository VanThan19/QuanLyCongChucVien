
-- =========================================================
-- DATABASE QUAN LY CONG CHUC, VIEN CHUC
-- SQL SERVER + SPRING BOOT + REACT
-- PHIEN BAN DA CHINH SUA
-- Dung chung cho tao moi va nang cap: chay lai nhieu lan khong loi, khong mat du lieu.
-- =========================================================

IF DB_ID(N'QuanLyCongChuc') IS NULL
BEGIN
    CREATE DATABASE QuanLyCongChuc;
END;
GO

USE QuanLyCongChuc;
GO

-- =========================================================
-- 1. BANG DON VI
-- =========================================================

IF OBJECT_ID(N'dbo.Units', N'U') IS NULL
CREATE TABLE Units (
    UnitId INT IDENTITY(1,1) PRIMARY KEY,
    UnitCode VARCHAR(20) NOT NULL UNIQUE,
    UnitName NVARCHAR(200) NOT NULL,
    Description NVARCHAR(500) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
);
GO

-- =========================================================
-- 2. BANG VAI TRO
-- =========================================================

IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
CREATE TABLE Roles (
    RoleId INT IDENTITY(1,1) PRIMARY KEY,
    RoleCode VARCHAR(30) NOT NULL UNIQUE,
    RoleName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(500) NULL,
    IsActive BIT NOT NULL DEFAULT 1
);
GO

-- =========================================================
-- 3. BANG TAI KHOAN
-- =========================================================

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    UnitId INT NULL,
    Username NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NOT NULL,
    FullName NVARCHAR(200) NOT NULL,
    Email NVARCHAR(255) NULL,
    Phone NVARCHAR(20) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    MustChangePassword BIT NOT NULL DEFAULT 1,
    LastLoginAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UpdatedAt DATETIME2 NULL,

    CONSTRAINT FK_Users_Units
        FOREIGN KEY (UnitId) REFERENCES Units(UnitId)
);
GO

-- =========================================================
-- 4. MOT TAI KHOAN CO THE CO NHIEU VAI TRO
-- =========================================================

IF OBJECT_ID(N'dbo.UserRoles', N'U') IS NULL
CREATE TABLE UserRoles (
    UserId INT NOT NULL,
    RoleId INT NOT NULL,
    AssignedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT PK_UserRoles PRIMARY KEY (UserId, RoleId),

    CONSTRAINT FK_UserRoles_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId),

    CONSTRAINT FK_UserRoles_Roles
        FOREIGN KEY (RoleId) REFERENCES Roles(RoleId)
);
GO

-- =========================================================
-- 5. BANG HO SO LY LICH CHINH
-- =========================================================

IF OBJECT_ID(N'dbo.EmployeeProfiles', N'U') IS NULL
CREATE TABLE EmployeeProfiles (
    EmployeeId INT IDENTITY(1,1) PRIMARY KEY,

    -- Don vi va ma ho so
    UnitId INT NOT NULL,
    EmployeeCode NVARCHAR(30) NOT NULL UNIQUE,

    -- Thong tin ca nhan
    BirthName NVARCHAR(200) NOT NULL,
    OtherName NVARCHAR(200) NULL,
    DateOfBirth DATE NULL,
    Gender NVARCHAR(20) NULL,
    BirthPlace NVARCHAR(500) NULL,
    Hometown NVARCHAR(500) NULL,
    Ethnicity NVARCHAR(100) NULL,
    Religion NVARCHAR(100) NULL,
    PermanentAddress NVARCHAR(500) NULL,
    CurrentAddress NVARCHAR(500) NULL,

    -- Thong tin tuyen dung
    RecruitmentOccupation NVARCHAR(200) NULL,
    RecruitmentDate DATE NULL,
    RecruitmentAgency NVARCHAR(300) NULL,

    -- Chuc vu va cong viec hien tai
    CurrentPosition NVARCHAR(200) NULL,
    AppointmentDate DATE NULL,
    MainDuty NVARCHAR(1000) NULL,

    -- Cong chuc hay vien chuc, do Phong TCCB chon. NULL la chua phan loai
    StaffCategory NVARCHAR(20) NULL,

    -- Ngach cong chuc
    CivilServiceRank NVARCHAR(200) NULL,
    RankAppointmentDate DATE NULL,
    RankCode NVARCHAR(50) NULL,

    -- Trinh do
    EducationLevel NVARCHAR(200) NULL,
    HighestQualification NVARCHAR(300) NULL,
    PoliticalTheory NVARCHAR(200) NULL,
    StateManagementLevel NVARCHAR(200) NULL,
    ForeignLanguage NVARCHAR(300) NULL,
    ComputerSkill NVARCHAR(300) NULL,

    -- Thong tin Dang
    PartyJoinDate DATE NULL,
    OfficialPartyDate DATE NULL,

    -- To chuc xa hoi
    SocialOrganizationHistory NVARCHAR(MAX) NULL,

    -- Nghia vu quan su
    MilitaryEnlistmentDate DATE NULL,
    MilitaryDischargeDate DATE NULL,
    HighestMilitaryRank NVARCHAR(200) NULL,

    -- Danh hieu, khen thuong, ky luat
    HighestHonorTitle NVARCHAR(300) NULL,
    WorkStrengths NVARCHAR(1000) NULL,
    Rewards NVARCHAR(MAX) NULL,
    Discipline NVARCHAR(MAX) NULL,

    -- Suc khoe
    HealthStatus NVARCHAR(200) NULL,
    HeightCm DECIMAL(5,2) NULL,
    WeightKg DECIMAL(5,2) NULL,
    BloodType NVARCHAR(10) NULL,
    WarInvalidCategory NVARCHAR(100) NULL,
    PolicyFamilyStatus NVARCHAR(300) NULL,

    -- Giay to
    IdentityNumber NVARCHAR(30) NULL,
    IdentityIssueDate DATE NULL,
    SocialInsuranceNumber NVARCHAR(50) NULL,
    PortraitPhoto NVARCHAR(500) NULL,

    -- Ly lich ca nhan va quan he nuoc ngoai
    PersonalHistory NVARCHAR(MAX) NULL,
    ForeignRelationsHistory NVARCHAR(MAX) NULL,
    ForeignRelativesHistory NVARCHAR(MAX) NULL,

    -- Danh gia co quan
    AgencyAssessment NVARCHAR(MAX) NULL,

    -- Trang thai ho so
    ProfileStatus NVARCHAR(30) NOT NULL DEFAULT N'DRAFT',

    -- Cong chinh sua ho so do Phong TCCB mo co thoi han
    EditWindowUntil DATETIME2 NULL,
    EditUnlockedBy INT NULL,
    EditUnlockReason NVARCHAR(255) NULL,

    -- Theo doi thao tac
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UpdatedAt DATETIME2 NULL,
    CreatedBy INT NULL,
    UpdatedBy INT NULL,

    -- Xoa mem
    IsDeleted BIT NOT NULL DEFAULT 0,
    DeletedAt DATETIME2 NULL,
    LeaveType NVARCHAR(20) NULL,
    LeaveDate DATE NULL,
    LeaveDecisionNumber NVARCHAR(100) NULL,

    CONSTRAINT FK_EmployeeProfiles_Units
        FOREIGN KEY (UnitId) REFERENCES Units(UnitId),

    CONSTRAINT FK_EmployeeProfiles_CreatedBy
        FOREIGN KEY (CreatedBy) REFERENCES Users(UserId),

    CONSTRAINT FK_EmployeeProfiles_UpdatedBy
        FOREIGN KEY (UpdatedBy) REFERENCES Users(UserId),

    CONSTRAINT FK_EmployeeProfiles_EditUnlockedBy
        FOREIGN KEY (EditUnlockedBy) REFERENCES Users(UserId),

    CONSTRAINT CK_EmployeeProfiles_Gender
        CHECK (
            Gender IS NULL
            OR Gender IN (N'Nam', N'Nữ', N'Khác')
        ),

    CONSTRAINT CK_EmployeeProfiles_StaffCategory
        CHECK (StaffCategory IN (N'CONG_CHUC', N'VIEN_CHUC')),

    CONSTRAINT CK_EmployeeProfiles_Height
        CHECK (HeightCm IS NULL OR HeightCm > 0),

    CONSTRAINT CK_EmployeeProfiles_Weight
        CHECK (WeightKg IS NULL OR WeightKg > 0),

    CONSTRAINT CK_EmployeeProfiles_DateOfBirth
        CHECK (
            DateOfBirth IS NULL
            OR DateOfBirth <= CAST(GETDATE() AS DATE)
        ),

    CONSTRAINT CK_EmployeeProfiles_Status
        CHECK (
            ProfileStatus IN (
                N'DRAFT',
                N'PENDING',
                N'APPROVED',
                N'REJECTED',
                N'ACTIVE',
                N'INACTIVE'
            )
        )
);
GO

-- =========================================================
-- 6. LIEN KET TAI KHOAN VOI HO SO CA NHAN
-- =========================================================

IF OBJECT_ID(N'dbo.UserEmployeeLinks', N'U') IS NULL
CREATE TABLE UserEmployeeLinks (
    UserId INT NOT NULL PRIMARY KEY,
    EmployeeId INT NOT NULL UNIQUE,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_UserEmployeeLinks_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId),

    CONSTRAINT FK_UserEmployeeLinks_Employees
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId)
);
GO

-- =========================================================
-- 7. QUA TRINH DAO TAO, BOI DUONG
-- Da doi FromDate, ToDate sang DATE
-- =========================================================

IF OBJECT_ID(N'dbo.TrainingHistories', N'U') IS NULL
CREATE TABLE TrainingHistories (
    TrainingId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    SchoolName NVARCHAR(255) NULL,
    Major NVARCHAR(255) NULL,
    FromDate DATE NULL,
    ToDate DATE NULL,
    TrainingType NVARCHAR(100) NULL,
    Certificate NVARCHAR(255) NULL,
    Notes NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_TrainingHistories_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT CK_TrainingHistories_Dates
        CHECK (
            FromDate IS NULL
            OR ToDate IS NULL
            OR ToDate >= FromDate
        )
);
GO

-- =========================================================
-- 8. QUA TRINH CONG TAC
-- =========================================================

IF OBJECT_ID(N'dbo.WorkHistories', N'U') IS NULL
CREATE TABLE WorkHistories (
    WorkId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    FromDate DATE NULL,
    ToDate DATE NULL,
    PositionTitle NVARCHAR(255) NULL,
    WorkingUnit NVARCHAR(255) NULL,
    JobDescription NVARCHAR(MAX) NULL,
    Notes NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_WorkHistories_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT CK_WorkHistories_Dates
        CHECK (
            FromDate IS NULL
            OR ToDate IS NULL
            OR ToDate >= FromDate
        )
);
GO

-- =========================================================
-- 9. QUAN HE GIA DINH
-- =========================================================

IF OBJECT_ID(N'dbo.FamilyRelations', N'U') IS NULL
CREATE TABLE FamilyRelations (
    RelationId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    Relationship NVARCHAR(50) NULL,
    FullName NVARCHAR(200) NULL,
    YearOfBirth INT NULL,
    Occupation NVARCHAR(300) NULL,
    Workplace NVARCHAR(300) NULL,
    Address NVARCHAR(500) NULL,
    Details NVARCHAR(MAX) NULL,
    Side NVARCHAR(20) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_FamilyRelations_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT CK_FamilyRelations_Side
        CHECK (
            Side IS NULL
            OR Side IN (N'SELF', N'SPOUSE')
        ),

    CONSTRAINT CK_FamilyRelations_Year
        CHECK (
            YearOfBirth IS NULL
            OR YearOfBirth BETWEEN 1800 AND 2200
        )
);
GO

-- =========================================================
-- 10. LICH SU LUONG
-- MonthYear luu ngay dau tien cua thang
-- Vi du: 2026-10-01
-- =========================================================

IF OBJECT_ID(N'dbo.SalaryHistories', N'U') IS NULL
CREATE TABLE SalaryHistories (
    SalaryHistoryId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    MonthYear DATE NOT NULL,
    RankCode NVARCHAR(50) NULL,
    Grade NVARCHAR(20) NULL,
    Coefficient DECIMAL(6,3) NULL,
    AllowanceCoefficient DECIMAL(8,3) NULL,
    DecisionNumber NVARCHAR(100) NULL,
    DecisionDate DATE NULL,
    Notes NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_SalaryHistories_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT CK_SalaryHistories_FirstDay
        CHECK (DAY(MonthYear) = 1),

    CONSTRAINT CK_SalaryHistories_Coefficient
        CHECK (
            Coefficient IS NULL
            OR Coefficient >= 0
        )
);
GO

-- =========================================================
-- 11. LICH SU CHUC VU
-- =========================================================

IF OBJECT_ID(N'dbo.PositionHistories', N'U') IS NULL
CREATE TABLE PositionHistories (
    PositionHistoryId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    PositionTitle NVARCHAR(255) NOT NULL,
    UnitName NVARCHAR(255) NULL,
    FromDate DATE NULL,
    ToDate DATE NULL,
    DecisionNumber NVARCHAR(100) NULL,
    DecisionDate DATE NULL,
    Notes NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_PositionHistories_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT CK_PositionHistories_Dates
        CHECK (
            FromDate IS NULL
            OR ToDate IS NULL
            OR ToDate >= FromDate
        )
);
GO

-- =========================================================
-- 12. HO SO DINH KEM / SO HOA
-- FileUrl co the la duong dan luu tru hoac URL
-- =========================================================

IF OBJECT_ID(N'dbo.ProfileAttachments', N'U') IS NULL
CREATE TABLE ProfileAttachments (
    AttachmentId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    FileName NVARCHAR(255) NOT NULL,
    OriginalFileName NVARCHAR(255) NULL,
    FileUrl NVARCHAR(1000) NOT NULL,
    FileType NVARCHAR(100) NULL,
    FileSize BIGINT NULL,
    Description NVARCHAR(500) NULL,
    UploadedBy INT NULL,
    UploadedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    IsDeleted BIT NOT NULL DEFAULT 0,

    CONSTRAINT FK_ProfileAttachments_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT FK_ProfileAttachments_User
        FOREIGN KEY (UploadedBy)
        REFERENCES Users(UserId),

    CONSTRAINT CK_ProfileAttachments_FileSize
        CHECK (FileSize IS NULL OR FileSize >= 0)
);
GO

-- =========================================================
-- 13. YEU CAU BO SUNG / CAP NHAT LY LICH
-- =========================================================

IF OBJECT_ID(N'dbo.ProfileUpdateRequests', N'U') IS NULL
CREATE TABLE ProfileUpdateRequests (
    RequestId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    RequestedBy INT NOT NULL,
    RequestTitle NVARCHAR(200) NOT NULL,
    RequestDescription NVARCHAR(MAX) NULL,

    -- Noi dung de nghi cap nhat dang JSON
    RequestedChanges NVARCHAR(MAX) NULL,

    RequestStatus NVARCHAR(30) NOT NULL DEFAULT N'PENDING',
    ReviewedBy INT NULL,
    ReviewedAt DATETIME2 NULL,
    ReviewComment NVARCHAR(MAX) NULL,

    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    UpdatedAt DATETIME2 NULL,

    CONSTRAINT FK_ProfileUpdateRequests_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT FK_ProfileUpdateRequests_Requester
        FOREIGN KEY (RequestedBy)
        REFERENCES Users(UserId),

    CONSTRAINT FK_ProfileUpdateRequests_Reviewer
        FOREIGN KEY (ReviewedBy)
        REFERENCES Users(UserId),

    CONSTRAINT CK_ProfileUpdateRequests_Status
        CHECK (
            RequestStatus IN (
                N'PENDING',
                N'APPROVED',
                N'REJECTED',
                N'CANCELLED'
            )
        ),

    CONSTRAINT CK_ProfileUpdateRequests_JSON
        CHECK (
            RequestedChanges IS NULL
            OR ISJSON(RequestedChanges) = 1
        )
);
GO

-- =========================================================
-- 14. NHAT KY HOAT DONG HE THONG
-- =========================================================

IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
CREATE TABLE AuditLogs (
    AuditLogId BIGINT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NULL,
    ActionName NVARCHAR(100) NOT NULL,
    EntityName NVARCHAR(100) NULL,
    EntityId NVARCHAR(100) NULL,
    OldData NVARCHAR(MAX) NULL,
    NewData NVARCHAR(MAX) NULL,
    IpAddress VARCHAR(50) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_AuditLogs_Users
        FOREIGN KEY (UserId) REFERENCES Users(UserId)
);
GO

-- =========================================================
-- 15. HOP DONG LAM VIEC / LAO DONG
-- =========================================================

IF OBJECT_ID(N'dbo.Contracts', N'U') IS NULL
CREATE TABLE Contracts (
    ContractId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    ContractNumber NVARCHAR(100) NOT NULL,
    ContractType NVARCHAR(50) NOT NULL,
    SignDate DATE NOT NULL,
    EffectiveDate DATE NOT NULL,
    ExpirationDate DATE NULL,
    PositionTitle NVARCHAR(150) NULL,
    SignerName NVARCHAR(150) NULL,
    SignerPosition NVARCHAR(150) NULL,
    AttachmentUrl NVARCHAR(500) NULL,
    Notes NVARCHAR(500) NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT N'ACTIVE',
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_Contracts_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId)
);
GO

-- =========================================================
-- 16. KHEN THUONG VA KY LUAT
-- RecordType: REWARD (khen thuong) hoac DISCIPLINE (ky luat)
-- =========================================================

IF OBJECT_ID(N'dbo.DisciplineAndRewards', N'U') IS NULL
CREATE TABLE DisciplineAndRewards (
    RecordId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    RecordType NVARCHAR(20) NOT NULL,
    Category NVARCHAR(100) NOT NULL,
    DecisionNumber NVARCHAR(100) NOT NULL,
    DecisionDate DATE NOT NULL,
    EffectiveDate DATE NOT NULL,
    ExpirationDate DATE NULL,
    Reason NVARCHAR(500) NOT NULL,
    SignerName NVARCHAR(150) NULL,
    AttachmentUrl NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_DisciplineAndRewards_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId)
);
GO

-- =========================================================
-- 17. NGOAI NGU
-- =========================================================

IF OBJECT_ID(N'dbo.ForeignLanguages', N'U') IS NULL
CREATE TABLE ForeignLanguages (
    LanguageId INT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    Language NVARCHAR(100) NOT NULL,
    Level NVARCHAR(50) NOT NULL,
    Issuer NVARCHAR(255) NOT NULL,
    IssueYear INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_ForeignLanguages_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId)
);
GO

-- =========================================================
-- 18. DANH GIA, XEP LOAI HANG NAM
-- Moi can bo chi co mot ket qua trong mot nam
-- =========================================================

IF OBJECT_ID(N'dbo.StaffEvaluations', N'U') IS NULL
CREATE TABLE StaffEvaluations (
    EvaluationId BIGINT IDENTITY(1,1) PRIMARY KEY,
    EmployeeId INT NOT NULL,
    UnitId INT NOT NULL,
    EvaluationYear INT NOT NULL,
    Classification NVARCHAR(50) NOT NULL DEFAULT N'UNRATED',
    GeneralScore DECIMAL(5,2) NULL,
    ResultScore DECIMAL(5,2) NULL,
    Note NVARCHAR(500) NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT N'DRAFT',
    EvaluatedBy INT NULL,
    EvaluatedAt DATETIME2 NULL,
    HrNote NVARCHAR(500) NULL,
    HrReviewedBy INT NULL,
    HrReviewedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NULL DEFAULT SYSDATETIME(),
    UpdatedAt DATETIME2 NULL,

    CONSTRAINT UQ_StaffEvaluations_Employee_Year
        UNIQUE (EmployeeId, EvaluationYear),

    CONSTRAINT FK_StaffEvaluations_Employee
        FOREIGN KEY (EmployeeId)
        REFERENCES EmployeeProfiles(EmployeeId),

    CONSTRAINT FK_StaffEvaluations_Unit
        FOREIGN KEY (UnitId)
        REFERENCES Units(UnitId),

    CONSTRAINT CK_StaffEvaluations_Classification
        CHECK (
            Classification IN (
                N'EXCELLENT',
                N'GOOD',
                N'SATISFACTORY',
                N'UNSATISFACTORY',
                N'UNRATED'
            )
        ),

    CONSTRAINT CK_StaffEvaluations_Status
        CHECK (
            Status IN (
                N'DRAFT',
                N'SUBMITTED',
                N'REVIEWED',
                N'REJECTED',
                N'APPROVED'
            )
        )
);
GO

-- =========================================================
-- NANG CAP CO SO DU LIEU TAO TU PHIEN BAN CU
-- CSDL tao moi da co san, cac lenh duoi day khong doi gi.
-- Sau khi nang cap, ho so chua co muc Cong chuc / Vien chuc thi chon tren web.
-- =========================================================

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveType') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveType NVARCHAR(20) NULL;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveDate') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveDate DATE NULL;
GO

IF COL_LENGTH(N'dbo.EmployeeProfiles', N'LeaveDecisionNumber') IS NULL
    ALTER TABLE dbo.EmployeeProfiles ADD LeaveDecisionNumber NVARCHAR(100) NULL;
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

IF COL_LENGTH(N'dbo.StaffEvaluations', N'GeneralScore') IS NULL
    ALTER TABLE dbo.StaffEvaluations ADD GeneralScore DECIMAL(5,2) NULL;
GO

IF COL_LENGTH(N'dbo.StaffEvaluations', N'ResultScore') IS NULL
    ALTER TABLE dbo.StaffEvaluations ADD ResultScore DECIMAL(5,2) NULL;
GO

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_StaffEvaluations_Status')
    ALTER TABLE dbo.StaffEvaluations DROP CONSTRAINT CK_StaffEvaluations_Status;
GO

ALTER TABLE dbo.StaffEvaluations ADD CONSTRAINT CK_StaffEvaluations_Status
    CHECK (Status IN (N'DRAFT', N'SUBMITTED', N'REVIEWED', N'REJECTED', N'APPROVED'));
GO

-- =========================================================
-- 19. DU LIEU MAU VAI TRO
-- =========================================================

INSERT INTO Roles (RoleCode, RoleName, Description)
SELECT V.RoleCode, V.RoleName, V.Description
FROM (VALUES
(
    'BOARD',
    N'Ban Giám hiệu',
    N'Phê duyệt kết quả đánh giá, xếp loại trưởng đơn vị, xem hồ sơ toàn cơ quan'
),
(
    'ADMIN',
    N'Quản trị hệ thống',
    N'Quản lý hệ thống, đơn vị, tài khoản và phân quyền'
),
(
    'HR_MANAGER',
    N'Quản lý nhân sự',
    N'Quản lý nghiệp vụ nhân sự và báo cáo theo phạm vi được cấp'
),
(
    'UNIT_MANAGER',
    N'Trưởng đơn vị',
    N'Quản lý, xem xét hồ sơ trong đơn vị mình'
),
(
    'HR_OFFICER',
    N'Cán bộ tổ chức',
    N'Nhập liệu, cập nhật và quản lý hồ sơ theo phạm vi được cấp'
),
(
    'EMPLOYEE',
    N'Cán bộ',
    N'Xem hồ sơ cá nhân và gửi yêu cầu cập nhật'
)
) AS V (RoleCode, RoleName, Description)
WHERE NOT EXISTS (SELECT 1 FROM Roles R WHERE R.RoleCode = V.RoleCode);
GO

-- =========================================================
-- 20. TAO 10 DON VI MAU
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM Units)
BEGIN
    DECLARE @i INT = 1;
    DECLARE @UnitCode VARCHAR(20);

    WHILE @i <= 10
    BEGIN
        SET @UnitCode =
            'DV' + RIGHT('00' + CAST(@i AS VARCHAR(2)), 2);

        INSERT INTO Units (UnitCode, UnitName, Description)
        VALUES (
            @UnitCode,
            CONCAT(N'Đơn vị ', @i),
            CONCAT(N'Đơn vị mẫu số ', @i)
        );

        SET @i = @i + 1;
    END;
END;
GO

-- =========================================================
-- 21. CHI MUC TIM KIEM
-- =========================================================

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_EmployeeProfiles_UnitId' AND object_id = OBJECT_ID(N'dbo.EmployeeProfiles'))
CREATE INDEX IX_EmployeeProfiles_UnitId
ON EmployeeProfiles(UnitId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_EmployeeProfiles_BirthName' AND object_id = OBJECT_ID(N'dbo.EmployeeProfiles'))
CREATE INDEX IX_EmployeeProfiles_BirthName
ON EmployeeProfiles(BirthName);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_EmployeeProfiles_IsDeleted' AND object_id = OBJECT_ID(N'dbo.EmployeeProfiles'))
CREATE INDEX IX_EmployeeProfiles_IsDeleted
ON EmployeeProfiles(IsDeleted);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_TrainingHistories_EmployeeId' AND object_id = OBJECT_ID(N'dbo.TrainingHistories'))
CREATE INDEX IX_TrainingHistories_EmployeeId
ON TrainingHistories(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_WorkHistories_EmployeeId' AND object_id = OBJECT_ID(N'dbo.WorkHistories'))
CREATE INDEX IX_WorkHistories_EmployeeId
ON WorkHistories(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_FamilyRelations_EmployeeId' AND object_id = OBJECT_ID(N'dbo.FamilyRelations'))
CREATE INDEX IX_FamilyRelations_EmployeeId
ON FamilyRelations(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_SalaryHistories_EmployeeId' AND object_id = OBJECT_ID(N'dbo.SalaryHistories'))
CREATE INDEX IX_SalaryHistories_EmployeeId
ON SalaryHistories(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_PositionHistories_EmployeeId' AND object_id = OBJECT_ID(N'dbo.PositionHistories'))
CREATE INDEX IX_PositionHistories_EmployeeId
ON PositionHistories(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Contracts_EmployeeId' AND object_id = OBJECT_ID(N'dbo.Contracts'))
CREATE INDEX IX_Contracts_EmployeeId
ON Contracts(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_DisciplineAndRewards_EmployeeId' AND object_id = OBJECT_ID(N'dbo.DisciplineAndRewards'))
CREATE INDEX IX_DisciplineAndRewards_EmployeeId
ON DisciplineAndRewards(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ForeignLanguages_EmployeeId' AND object_id = OBJECT_ID(N'dbo.ForeignLanguages'))
CREATE INDEX IX_ForeignLanguages_EmployeeId
ON ForeignLanguages(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_StaffEvaluations_Unit_Year' AND object_id = OBJECT_ID(N'dbo.StaffEvaluations'))
CREATE INDEX IX_StaffEvaluations_Unit_Year
ON StaffEvaluations(UnitId, EvaluationYear);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ProfileAttachments_EmployeeId' AND object_id = OBJECT_ID(N'dbo.ProfileAttachments'))
CREATE INDEX IX_ProfileAttachments_EmployeeId
ON ProfileAttachments(EmployeeId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ProfileUpdateRequests_Status' AND object_id = OBJECT_ID(N'dbo.ProfileUpdateRequests'))
CREATE INDEX IX_ProfileUpdateRequests_Status
ON ProfileUpdateRequests(RequestStatus);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
CREATE INDEX IX_AuditLogs_CreatedAt
ON AuditLogs(CreatedAt);
GO

-- =========================================================
-- 22. KIEM TRA CAC BANG
-- =========================================================

SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;
GO

-- =========================================================
-- 23. KIEM TRA 10 DON VI
-- =========================================================

SELECT *
FROM Units
ORDER BY UnitId;
GO

-- =========================================================
-- 24. KIEM TRA CAC VAI TRO
-- =========================================================

SELECT *
FROM Roles
ORDER BY RoleId;
GO

-- =========================================================
-- 25. TRUY VAN DANH SACH HO SO
-- =========================================================

SELECT
    E.EmployeeId,
    E.EmployeeCode,
    E.BirthName,
    E.DateOfBirth,
    E.Gender,
    U.UnitName,
    E.CurrentPosition,
    E.ProfileStatus
FROM EmployeeProfiles E
INNER JOIN Units U
    ON E.UnitId = U.UnitId
WHERE E.IsDeleted = 0
ORDER BY E.BirthName;
GO
