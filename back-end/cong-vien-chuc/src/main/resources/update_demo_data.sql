SET NOCOUNT ON;
BEGIN TRANSACTION;

BEGIN TRY
    -------------------------------------------------------------------------------
    -- 1. CẬP NHẬT TÀI KHOẢN VÀ HỒ SƠ: CÁN BỘ VIÊN CHỨC (nhanvien)
    -------------------------------------------------------------------------------
    PRINT N'1. Đang chuẩn hóa hồ sơ Cán bộ (nhanvien)...';

    -- Cập nhật thông tin User
    UPDATE Users 
    SET FullName = N'TS. Nguyễn Văn Thân', 
        Email = 'nvthan@ctu.edu.vn',
        IsActive = 1
    WHERE Username = 'nhanvien';

    -- Cập nhật thông tin hồ sơ lý lịch chuẩn 2C-BNV
    UPDATE EmployeeProfiles
    SET UnitId = 1,
        EmployeeCode = 'CB01888',
        BirthName = N'Nguyễn Văn Thân',
        DateOfBirth = '1990-08-15',
        Gender = N'Nam',
        BirthPlace = N'Xã Hưng Chính, TP. Vinh, Tỉnh Nghệ An',
        Hometown = N'Xã Hưng Nguyên, Huyện Hưng Nguyên, Tỉnh Nghệ An',
        Ethnicity = N'Kinh',
        Religion = N'Không',
        PermanentAddress = N'Số 123 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 123 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Giảng viên tập sự',
        RecruitmentDate = '2014-09-01',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Phó Trưởng Bộ môn Kỹ thuật Phần mềm',
        AppointmentDate = '2021-01-15',
        MainDuty = N'Giảng dạy các học phần chuyên sâu ngành KTPM, nghiên cứu khoa học, hướng dẫn luận văn thạc sĩ và phát triển phần mềm.',
        CivilServiceRank = N'Giảng viên chính (hạng II)',
        RankAppointmentDate = '2021-01-15',
        RankCode = 'V.07.01.02',
        EducationLevel = N'12/12',
        HighestQualification = N'Tiến sĩ Khoa học Máy tính',
        PoliticalTheory = N'Trung cấp',
        StateManagementLevel = N'Chuyên viên chính',
        ForeignLanguage = N'Tiếng Anh C1 (IELTS 7.5)',
        ComputerSkill = N'Chuẩn kỹ năng CNTT nâng cao',
        PartyJoinDate = '2015-05-19',
        OfficialPartyDate = '2016-05-19',
        IdentityNumber = '040090001234',
        IdentityIssueDate = '2021-04-10',
        SocialInsuranceNumber = '7914012345',
        HealthStatus = N'Tốt',
        HeightCm = 172,
        WeightKg = 68,
        BloodType = 'O',
        WarInvalidCategory = N'Không',
        PolicyFamilyStatus = N'Không',
        Rewards = N'Chiến sĩ thi đua cấp cơ sở (2022, 2023, 2024); Bằng khen của Bộ trưởng Bộ Giáo dục và Đào tạo năm 2023',
        Discipline = N'Không',
        AgencyAssessment = N'Cán bộ có bản lĩnh chính trị vững vàng, phẩm chất đạo đức tốt, năng lực chuyên môn và nghiên cứu khoa học xuất sắc; hoàn thành xuất sắc nhiệm vụ được giao.',
        ProfileStatus = 'APPROVED'
    WHERE EmployeeId = 1;

    -- Xóa dữ liệu cũ và thêm Quá trình công tác chuẩn
    DELETE FROM WorkHistories WHERE EmployeeId = 1;
    INSERT INTO WorkHistories (EmployeeId, FromDate, ToDate, PositionTitle, WorkingUnit, JobDescription, Notes, CreatedAt)
    VALUES 
    (1, '2013-09-01', '2014-08-31', N'Giảng viên tập sự', N'Bộ môn Kỹ thuật Phần mềm, Khoa CNTT - ĐH Cần Thơ', N'Trợ giảng, hướng dẫn thực hành phòng máy và phụ trách lab', NULL, SYSDATETIME()),
    (1, '2014-09-01', '2020-12-31', N'Giảng viên', N'Khoa Công nghệ thông tin - ĐH Cần Thơ', N'Giảng dạy các môn cơ sở ngành và chuyên ngành Công nghệ phần mềm', NULL, SYSDATETIME()),
    (1, '2021-01-01', NULL, N'Phó Trưởng Bộ môn', N'Bộ môn Kỹ thuật Phần mềm, Khoa CNTT - ĐH Cần Thơ', N'Phụ trách chuyên môn đào tạo, nghiên cứu khoa học và phát triển chương trình tiên tiến', NULL, SYSDATETIME());

    -- Xóa dữ liệu cũ và thêm Quá trình đào tạo chuẩn
    DELETE FROM TrainingHistories WHERE EmployeeId = 1;
    INSERT INTO TrainingHistories (EmployeeId, SchoolName, Major, FromDate, ToDate, TrainingType, Certificate, Notes, CreatedAt)
    VALUES 
    (1, N'Trường Đại học Cần Thơ', N'Kỹ sư Công nghệ Thông tin', '2008-09-01', '2013-06-30', N'Chính quy', N'Bằng Kỹ sư (Hạng Xuất sắc)', N'Tốt nghiệp thủ khoa ngành', SYSDATETIME()),
    (1, N'Trường Đại học Bách Khoa - ĐHQG TP.HCM', N'Thạc sĩ Khoa học Máy tính', '2014-09-01', '2016-11-30', N'Chính quy', N'Bằng Thạc sĩ', N'Đề tài Trí tuệ nhân tạo', SYSDATETIME()),
    (1, N'National University of Singapore (NUS)', N'Tiến sĩ Khoa học Máy tính', '2017-09-01', '2020-10-31', N'Tập trung', N'Bằng Tiến sĩ (Ph.D)', N'Học bổng toàn phần chính phủ', SYSDATETIME());

    -- Xóa dữ liệu cũ và thêm Quan hệ gia đình chuẩn
    DELETE FROM FamilyRelations WHERE EmployeeId = 1;
    INSERT INTO FamilyRelations (EmployeeId, Relationship, FullName, YearOfBirth, Occupation, Workplace, Address, Details, Side, CreatedAt)
    VALUES 
    (1, N'Cha', N'Nguyễn Văn Hòa', 1960, N'Cán bộ hưu trí', N'Nguyên Hiệu trưởng trường THPT', N'TP. Vinh, Tỉnh Nghệ An', N'Đảng viên Đảng Cộng sản Việt Nam', 'SELF', SYSDATETIME()),
    (1, N'Mẹ', N'Trần Thị Mai', 1963, N'Dược sĩ', N'Bệnh viện Đa khoa Tỉnh', N'TP. Vinh, Tỉnh Nghệ An', NULL, 'SELF', SYSDATETIME()),
    (1, N'Vợ', N'Lê Thị Thùy Dung', 1992, N'Bác sĩ chuyên khoa', N'Bệnh viện Đa khoa Trung ương Cần Thơ', N'Số 123 Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, Cần Thơ', NULL, 'SELF', SYSDATETIME()),
    (1, N'Con', N'Nguyễn Minh Khôi', 2019, N'Học sinh', N'Trường Tiểu học Mạc Đĩnh Chi', N'TP. Cần Thơ', NULL, 'SELF', SYSDATETIME()),
    (1, N'Cha vợ', N'Lê Văn Phát', 1962, N'Kỹ sư Nông nghiệp', N'Sở Nông nghiệp & PTNT Cần Thơ', N'Q. Ninh Kiều, TP. Cần Thơ', NULL, 'SPOUSE', SYSDATETIME()),
    (1, N'Mẹ vợ', N'Nguyễn Thị Kim Loan', 1965, N'Giáo viên', N'Trường THPT Chuyên Lý Tự Trọng', N'Q. Ninh Kiều, TP. Cần Thơ', NULL, 'SPOUSE', SYSDATETIME());

    -- Thêm diễn biến lương chuẩn
    DELETE FROM SalaryHistories WHERE EmployeeId = 1;
    INSERT INTO SalaryHistories (EmployeeId, MonthYear, RankCode, Grade, Coefficient, AllowanceCoefficient, DecisionNumber, DecisionDate, Notes, CreatedAt)
    VALUES 
    (1, '2020-01-01', 'V.07.01.02', N'Bậc 3', 4.74, 0.40, N'125/QĐ-ĐHCT', '2019-12-25', N'Nâng bậc lương thường xuyên', SYSDATETIME()),
    (1, '2023-01-01', 'V.07.01.02', N'Bậc 4', 5.08, 0.40, N'342/QĐ-ĐHCT', '2022-12-28', N'Nâng bậc lương định kỳ ngạch GV chính', SYSDATETIME());

    -------------------------------------------------------------------------------
    -- 2. CẬP NHẬT TÀI KHOẢN VÀ HỒ SƠ: TRƯỞNG ĐƠN VỊ (truongdonvi)
    -------------------------------------------------------------------------------
    PRINT N'2. Đang chuẩn hóa hồ sơ Trưởng Đơn vị (truongdonvi)...';

    -- Cập nhật User truongdonvi
    UPDATE Users 
    SET FullName = N'PGS.TS Lê Hoàng Nam',
        Email = 'lehoangnam@ctu.edu.vn',
        IsActive = 1
    WHERE Username = 'truongdonvi';

    -- Kiểm tra xem đã có EmployeeProfile cho Trưởng khoa chưa
    DECLARE @TruongDvEmpId INT = NULL;
    SELECT @TruongDvEmpId = EmployeeId FROM EmployeeProfiles WHERE EmployeeCode = 'CB01000';

    IF @TruongDvEmpId IS NULL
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
            1, 'CB01000', N'Lê Hoàng Nam', '1975-03-20', N'Nam', N'TP. Cần Thơ', N'Huyện Phong Điền, TP. Cần Thơ',
            N'Kinh', N'Không', N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
            N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ', N'Giảng viên',
            '1998-09-01', N'Trường Đại học Cần Thơ', N'Trưởng Khoa', '2019-05-15',
            N'Chịu trách nhiệm toàn diện quản lý, điều hành hoạt động đào tạo, NCKH, nhân sự và tài chính của Khoa Công nghệ thông tin',
            N'Giảng viên cao cấp (hạng I)', '2018-01-01', 'V.07.01.01', N'12/12',
            N'Phó Giáo sư, Tiến sĩ Công nghệ Thông tin', N'Cao cấp', N'Chuyên viên cao cấp',
            N'Tiếng Anh C2 (Toefl iBT 105)', N'Chuẩn kỹ năng CNTT nâng cao', '2005-02-03', '2006-02-03',
            '040075001111', '2021-01-15', '7998012345', N'Tốt', 170, 70, 'A', N'Không', N'Không',
            N'Huân chương Lao động hạng Ba (2021), Nhà giáo Ưu tú (2020), Chiến sĩ thi đua toàn quốc (2019)',
            N'Không', N'Cán bộ quản lý gương mẫu, có uy tín cao, tầm nhìn chiến lược, hoàn thành xuất sắc mọi nhiệm vụ.',
            'APPROVED', SYSDATETIME(), 0
        );
        SET @TruongDvEmpId = SCOPE_IDENTITY();
    END

    -- Liên kết UserId 15 (truongdonvi) với @TruongDvEmpId
    DECLARE @TruongDvUserId INT;
    SELECT @TruongDvUserId = UserId FROM Users WHERE Username = 'truongdonvi';

    IF NOT EXISTS (SELECT 1 FROM UserEmployeeLinks WHERE UserId = @TruongDvUserId)
    BEGIN
        INSERT INTO UserEmployeeLinks (UserId, EmployeeId, CreatedAt)
        VALUES (@TruongDvUserId, @TruongDvEmpId, SYSDATETIME());
    END
    ELSE
    BEGIN
        UPDATE UserEmployeeLinks SET EmployeeId = @TruongDvEmpId WHERE UserId = @TruongDvUserId;
    END

    -------------------------------------------------------------------------------
    -- 3. CẬP NHẬT TÀI KHOẢN VÀ HỒ SƠ: TRƯỞNG PHÒNG TCCB (hrmanager)
    -------------------------------------------------------------------------------
    PRINT N'3. Đang chuẩn hóa hồ sơ Trưởng Phòng TCCB (hrmanager)...';

    -- Cập nhật User hrmanager
    UPDATE Users 
    SET FullName = N'PGS.TS Trần Văn Hùng',
        Email = 'tranvanhung@ctu.edu.vn',
        IsActive = 1
    WHERE Username = 'hrmanager';

    -- Kiểm tra xem đã có EmployeeProfile cho Trưởng phòng TCCB chưa
    DECLARE @HrManagerEmpId INT = NULL;
    SELECT @HrManagerEmpId = EmployeeId FROM EmployeeProfiles WHERE EmployeeCode = 'CB05000';

    IF @HrManagerEmpId IS NULL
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
            5, 'CB05000', N'Trần Văn Hùng', '1973-11-12', N'Nam', N'TP. Cần Thơ', N'Huyện Châu Thành, Tỉnh Hậu Giang',
            N'Kinh', N'Không', N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
            N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ', N'Chuyên viên tổ chức',
            '1996-10-01', N'Trường Đại học Cần Thơ', N'Trưởng Phòng Tổ chức Cán bộ', '2018-09-01',
            N'Tham mưu giúp Ban Giám hiệu về công tác quy hoạch, tuyển dụng, điều chuyển, bổ nhiệm, thi đua khen thưởng và chế độ chính sách toàn trường',
            N'Giảng viên cao cấp (hạng I)', '2017-06-01', 'V.07.01.01', N'12/12',
            N'Phó Giáo sư, Tiến sĩ Quản lý Giáo dục', N'Cao cấp', N'Chuyên viên cao cấp',
            N'Tiếng Anh B2 (IELTS 6.5)', N'Chuẩn kỹ năng CNTT nâng cao', '2003-05-19', '2004-05-19',
            '040073002222', '2021-02-20', '7996012345', N'Tốt', 168, 66, 'B', N'Không', N'Không',
            N'Huân chương Lao động hạng Nhì (2023), Bằng khen của Thủ tướng Chính phủ (2020)',
            N'Không', N'Cán bộ lãnh đạo trung kiên, nắm vững pháp luật viên chức, công tâm, mẫn cán, hoàn thành xuất sắc nhiệm vụ.',
            'APPROVED', SYSDATETIME(), 0
        );
        SET @HrManagerEmpId = SCOPE_IDENTITY();
    END

    -- Liên kết UserId 14 (hrmanager) với @HrManagerEmpId
    DECLARE @HrManagerUserId INT;
    SELECT @HrManagerUserId = UserId FROM Users WHERE Username = 'hrmanager';

    IF NOT EXISTS (SELECT 1 FROM UserEmployeeLinks WHERE UserId = @HrManagerUserId)
    BEGIN
        INSERT INTO UserEmployeeLinks (UserId, EmployeeId, CreatedAt)
        VALUES (@HrManagerUserId, @HrManagerEmpId, SYSDATETIME());
    END
    ELSE
    BEGIN
        UPDATE UserEmployeeLinks SET EmployeeId = @HrManagerEmpId WHERE UserId = @HrManagerUserId;
    END

    -------------------------------------------------------------------------------
    -- 4. CẬP NHẬT TÀI KHOẢN: QUẢN TRỊ VIÊN (admin)
    -------------------------------------------------------------------------------
    PRINT N'4. Đang chuẩn hóa tài khoản Quản trị hệ thống (admin)...';
    UPDATE Users 
    SET FullName = N'Quản trị viên Hệ thống',
        Email = 'admin@ctu.edu.vn',
        IsActive = 1
    WHERE Username = 'admin';

    COMMIT TRANSACTION;
    PRINT N'==> TẤT CẢ DỮ LIỆU ĐÃ ĐƯỢC CHUẨN HÓA THÀNH CÔNG 100%! <==';
END TRY
BEGIN CATCH
    ROLLBACK TRANSACTION;
    PRINT N'LỖI: ' + ERROR_MESSAGE();
    THROW;
END CATCH;
