SET NOCOUNT ON;
BEGIN TRANSACTION;
BEGIN TRY
    -- 1. TẠO USER hrofficer
    DECLARE @UserId INT;
    SELECT @UserId = UserId FROM Users WHERE Username = 'hrofficer';

    IF @UserId IS NULL
    BEGIN
        INSERT INTO Users (Username, PasswordHash, FullName, Email, Phone, UnitId, IsActive, MustChangePassword, CreatedAt)
        VALUES ('hrofficer', 'Hrofficer@123', N'ThS. Nguyễn Thị Thu Hà', 'thuha@ctu.edu.vn', '0912.345.678', 5, 1, 0, SYSDATETIME());
        SET @UserId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE Users 
        SET PasswordHash = 'Hrofficer@123',
            FullName = N'ThS. Nguyễn Thị Thu Hà',
            Email = 'thuha@ctu.edu.vn',
            UnitId = 5,
            IsActive = 1
        WHERE UserId = @UserId;
    END

    -- 2. GÁN ROLE HR_OFFICER (RoleId = 4)
    IF NOT EXISTS (SELECT 1 FROM UserRoles WHERE UserId = @UserId AND RoleId = 4)
    BEGIN
        INSERT INTO UserRoles (UserId, RoleId) VALUES (@UserId, 4);
    END

    -- 3. TẠO HỒ SƠ CÁN BỘ TRONG EmployeeProfiles
    DECLARE @EmpId INT;
    SELECT @EmpId = EmployeeId FROM EmployeeProfiles WHERE EmployeeCode = 'CB05001';

    IF @EmpId IS NULL
    BEGIN
        INSERT INTO EmployeeProfiles (
            UnitId, EmployeeCode, BirthName, DateOfBirth, Gender, BirthPlace, Hometown,
            Ethnicity, Religion, PermanentAddress, CurrentAddress, RecruitmentOccupation,
            RecruitmentDate, RecruitmentAgency, CurrentPosition, AppointmentDate, MainDuty,
            CivilServiceRank, RankAppointmentDate, RankCode, EducationLevel, HighestQualification,
            PoliticalTheory, StateManagementLevel, ForeignLanguage, ComputerSkill, PartyJoinDate,
            OfficialPartyDate, IdentityNumber, IdentityIssueDate, SocialInsuranceNumber,
            HealthStatus, HeightCm, WeightKg, BloodType, WarInvalidCategory, PolicyFamilyStatus,
            Rewards, Discipline, AgencyAssessment, ProfileStatus, CreatedAt, IsDeleted
        )
        VALUES (
            5, 'CB05001', N'Nguyễn Thị Thu Hà', '1988-06-18', N'Nữ', N'TP. Cần Thơ', N'Quận Ninh Kiều, TP. Cần Thơ',
            N'Kinh', N'Không', N'Số 15 Đường Trần Hưng Đạo, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
            N'Số 15 Đường Trần Hưng Đạo, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ', N'Chuyên viên nhân sự',
            '2011-10-01', N'Trường Đại học Cần Thơ', N'Chuyên viên Chính - Quản lý Hồ sơ Cán bộ', '2019-01-15',
            N'Chuyên trách tiếp nhận, thẩm tra và quản lý hồ sơ công chức viên chức toàn trường, thực hiện quy trình nâng bậc lương và bảo hiểm xã hội',
            N'Chuyên viên chính (hạng II)', '2019-01-15', '01.002', N'12/12',
            N'Thạc sĩ Quản trị Nhân lực', N'Trung cấp', N'Chuyên viên chính',
            N'Tiếng Anh B2 (IELTS 6.0)', N'Chuẩn kỹ năng CNTT nâng cao', '2016-09-02', '2017-09-02',
            '040188003333', '2021-03-10', '7911012345', N'Tốt', 160, 52, 'O', N'Không', N'Không',
            N'Chiến sĩ thi đua cấp cơ sở năm 2021, 2022, 2023; Giấy khen của Hiệu trưởng Trường ĐHCT',
            N'Không', N'Cán bộ mẫn cán, tận tụy, thành thạo nghiệp vụ quản lý hồ sơ viên chức, hoàn thành xuất sắc nhiệm vụ.',
            'APPROVED', SYSDATETIME(), 0
        );
        SET @EmpId = SCOPE_IDENTITY();
    END
    ELSE
    BEGIN
        UPDATE EmployeeProfiles
        SET BirthName = N'Nguyễn Thị Thu Hà',
            DateOfBirth = '1988-06-18',
            Gender = N'Nữ',
            CurrentPosition = N'Chuyên viên Chính - Quản lý Hồ sơ Cán bộ',
            CivilServiceRank = N'Chuyên viên chính (hạng II)',
            HighestQualification = N'Thạc sĩ Quản trị Nhân lực',
            ProfileStatus = 'APPROVED'
        WHERE EmployeeId = @EmpId;
    END

    -- 4. LIÊN KẾT UserEmployeeLinks
    IF NOT EXISTS (SELECT 1 FROM UserEmployeeLinks WHERE UserId = @UserId)
    BEGIN
        INSERT INTO UserEmployeeLinks (UserId, EmployeeId, CreatedAt)
        VALUES (@UserId, @EmpId, SYSDATETIME());
    END
    ELSE
    BEGIN
        UPDATE UserEmployeeLinks SET EmployeeId = @EmpId WHERE UserId = @UserId;
    END

    COMMIT TRANSACTION;
    PRINT N'TẠO TÀI KHOẢN VÀ HỒ SƠ HR_OFFICER THÀNH CÔNG!';
END TRY
BEGIN CATCH
    ROLLBACK TRANSACTION;
    PRINT N'LỖI: ' + ERROR_MESSAGE();
    THROW;
END CATCH;

