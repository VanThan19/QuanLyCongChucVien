[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$connString = "Server=127.0.0.1,1433;Database=QuanLyCongChuc;User Id=sa;Password=12;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connString)
$conn.Open()

$sql = @"
BEGIN TRANSACTION;
BEGIN TRY
    -- 1. CẬP NHẬT USERS
    UPDATE Users SET FullName = N'TS. Nguyễn Văn Thân', Email = 'nvthan@ctu.edu.vn' WHERE Username = 'nhanvien';
    UPDATE Users SET FullName = N'PGS.TS Lê Hoàng Nam', Email = 'lehoangnam@ctu.edu.vn' WHERE Username = 'truongdonvi';
    UPDATE Users SET FullName = N'PGS.TS Trần Văn Hùng', Email = 'tranvanhung@ctu.edu.vn' WHERE Username = 'hrmanager';
    UPDATE Users SET FullName = N'Quản trị viên Hệ thống', Email = 'admin@ctu.edu.vn' WHERE Username = 'admin';

    -- 2. CẬP NHẬT EMPLOYEE 1 (TS. Nguyễn Văn Thân)
    UPDATE EmployeeProfiles
    SET BirthName = N'Nguyễn Văn Thân',
        OtherName = NULL,
        BirthPlace = N'Xã Hưng Chính, TP. Vinh, Tỉnh Nghệ An',
        Hometown = N'Xã Hưng Nguyên, Huyện Hưng Nguyên, Tỉnh Nghệ An',
        Ethnicity = N'Kinh',
        Religion = N'Không',
        PermanentAddress = N'Số 123 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 123 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Giảng viên tập sự',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Phó Trưởng Bộ môn Kỹ thuật Phần mềm',
        MainDuty = N'Giảng dạy các học phần chuyên sâu ngành KTPM, nghiên cứu khoa học, hướng dẫn luận văn thạc sĩ và phát triển phần mềm.',
        CivilServiceRank = N'Giảng viên chính (hạng II)',
        RankCode = 'V.07.01.02',
        EducationLevel = N'12/12',
        HighestQualification = N'Tiến sĩ Khoa học Máy tính',
        PoliticalTheory = N'Trung cấp',
        StateManagementLevel = N'Chuyên viên chính',
        ForeignLanguage = N'Tiếng Anh C1 (IELTS 7.5)',
        ComputerSkill = N'Chuẩn kỹ năng CNTT nâng cao',
        HealthStatus = N'Tốt',
        WarInvalidCategory = N'Không',
        PolicyFamilyStatus = N'Không',
        Rewards = N'Chiến sĩ thi đua cấp cơ sở (2022, 2023, 2024); Bằng khen của Bộ trưởng Bộ Giáo dục và Đào tạo năm 2023',
        Discipline = N'Không',
        AgencyAssessment = N'Cán bộ có bản lĩnh chính trị vững vàng, phẩm chất đạo đức tốt, năng lực chuyên môn và nghiên cứu khoa học xuất sắc; hoàn thành xuất sắc nhiệm vụ được giao.',
        ProfileStatus = 'APPROVED'
    WHERE EmployeeId = 1;

    -- 3. CẬP NHẬT QUÁ TRÌNH CÔNG TÁC (WorkHistories)
    DELETE FROM WorkHistories WHERE EmployeeId = 1;
    INSERT INTO WorkHistories (EmployeeId, FromDate, ToDate, PositionTitle, WorkingUnit, JobDescription, Notes, CreatedAt)
    VALUES 
    (1, '2013-09-01', '2014-08-31', N'Giảng viên tập sự', N'Bộ môn Kỹ thuật Phần mềm, Khoa CNTT - ĐH Cần Thơ', N'Trợ giảng, hướng dẫn thực hành phòng máy và phụ trách lab', NULL, SYSDATETIME()),
    (1, '2014-09-01', '2020-12-31', N'Giảng viên', N'Khoa Công nghệ thông tin - ĐH Cần Thơ', N'Giảng dạy các môn cơ sở ngành và chuyên ngành Công nghệ phần mềm', NULL, SYSDATETIME()),
    (1, '2021-01-01', NULL, N'Phó Trưởng Bộ môn', N'Bộ môn Kỹ thuật Phần mềm, Khoa CNTT - ĐH Cần Thơ', N'Phụ trách chuyên môn đào tạo, nghiên cứu khoa học và phát triển chương trình tiên tiến', NULL, SYSDATETIME());

    -- 4. CẬP NHẬT QUÁ TRÌNH ĐÀO TẠO (TrainingHistories)
    DELETE FROM TrainingHistories WHERE EmployeeId = 1;
    INSERT INTO TrainingHistories (EmployeeId, SchoolName, Major, FromDate, ToDate, TrainingType, Certificate, Notes, CreatedAt)
    VALUES 
    (1, N'Trường Đại học Cần Thơ', N'Kỹ sư Công nghệ Thông tin', '2008-09-01', '2013-06-30', N'Chính quy', N'Bằng Kỹ sư (Hạng Xuất sắc)', N'Tốt nghiệp thủ khoa ngành', SYSDATETIME()),
    (1, N'Trường Đại học Bách Khoa - ĐHQG TP.HCM', N'Thạc sĩ Khoa học Máy tính', '2014-09-01', '2016-11-30', N'Chính quy', N'Bằng Thạc sĩ', N'Đề tài Trí tuệ nhân tạo', SYSDATETIME()),
    (1, N'National University of Singapore (NUS)', N'Tiến sĩ Khoa học Máy tính', '2017-09-01', '2020-10-31', N'Tập trung', N'Bằng Tiến sĩ (Ph.D)', N'Học bổng toàn phần chính phủ', SYSDATETIME());

    -- 5. CẬP NHẬT QUAN HỆ GIA ĐÌNH (FamilyRelations)
    DELETE FROM FamilyRelations WHERE EmployeeId = 1;
    INSERT INTO FamilyRelations (EmployeeId, Relationship, FullName, YearOfBirth, Occupation, Workplace, Address, Details, Side, CreatedAt)
    VALUES 
    (1, N'Cha', N'Nguyễn Văn Hòa', 1960, N'Cán bộ hưu trí', N'Nguyên Hiệu trưởng trường THPT', N'TP. Vinh, Tỉnh Nghệ An', N'Đảng viên Đảng Cộng sản Việt Nam', 'SELF', SYSDATETIME()),
    (1, N'Mẹ', N'Trần Thị Mai', 1963, N'Dược sĩ', N'Bệnh viện Đa khoa Tỉnh', N'TP. Vinh, Tỉnh Nghệ An', NULL, 'SELF', SYSDATETIME()),
    (1, N'Vợ', N'Lê Thị Thùy Dung', 1992, N'Bác sĩ chuyên khoa', N'Bệnh viện Đa khoa Trung ương Cần Thơ', N'Số 123 Đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, Cần Thơ', NULL, 'SELF', SYSDATETIME()),
    (1, N'Con', N'Nguyễn Minh Khôi', 2019, N'Học sinh', N'Trường Tiểu học Mạc Đĩnh Chi', N'TP. Cần Thơ', NULL, 'SELF', SYSDATETIME()),
    (1, N'Cha vợ', N'Lê Văn Phát', 1962, N'Kỹ sư Nông nghiệp', N'Sở Nông nghiệp & PTNT Cần Thơ', N'Q. Ninh Kiều, TP. Cần Thơ', NULL, 'SPOUSE', SYSDATETIME()),
    (1, N'Mẹ vợ', N'Nguyễn Thị Kim Loan', 1965, N'Giáo viên', N'Trường THPT Chuyên Lý Tự Trọng', N'Q. Ninh Kiều, TP. Cần Thơ', NULL, 'SPOUSE', SYSDATETIME());

    -- 6. CẬP NHẬT DIỄN BIẾN LƯƠNG (SalaryHistories)
    DELETE FROM SalaryHistories WHERE EmployeeId = 1;
    INSERT INTO SalaryHistories (EmployeeId, MonthYear, RankCode, Grade, Coefficient, AllowanceCoefficient, DecisionNumber, DecisionDate, Notes, CreatedAt)
    VALUES 
    (1, '2020-01-01', 'V.07.01.02', N'Bậc 3', 4.74, 0.40, N'125/QĐ-ĐHCT', '2019-12-25', N'Nâng bậc lương thường xuyên', SYSDATETIME()),
    (1, '2023-01-01', 'V.07.01.02', N'Bậc 4', 5.08, 0.40, N'342/QĐ-ĐHCT', '2022-12-28', N'Nâng bậc lương định kỳ ngạch GV chính', SYSDATETIME());

    -- 7. CẬP NHẬT TRƯỞNG KHOA (CB01000 - Lê Hoàng Nam)
    UPDATE EmployeeProfiles
    SET BirthName = N'Lê Hoàng Nam',
        BirthPlace = N'TP. Cần Thơ',
        Hometown = N'Huyện Phong Điền, TP. Cần Thơ',
        PermanentAddress = N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Giảng viên',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Trưởng Khoa',
        MainDuty = N'Chịu trách nhiệm toàn diện quản lý, điều hành hoạt động đào tạo, NCKH, nhân sự và tài chính của Khoa Công nghệ thông tin',
        CivilServiceRank = N'Giảng viên cao cấp (hạng I)',
        HighestQualification = N'Phó Giáo sư, Tiến sĩ Công nghệ Thông tin',
        PoliticalTheory = N'Cao cấp',
        StateManagementLevel = N'Chuyên viên cao cấp',
        ForeignLanguage = N'Tiếng Anh C2 (Toefl iBT 105)',
        ComputerSkill = N'Chuẩn kỹ năng CNTT nâng cao',
        Rewards = N'Huân chương Lao động hạng Ba (2021), Nhà giáo Ưu tú (2020), Chiến sĩ thi đua toàn quốc (2019)',
        Discipline = N'Không',
        AgencyAssessment = N'Cán bộ quản lý gương mẫu, có uy tín cao, tầm nhìn chiến lược, hoàn thành xuất sắc mọi nhiệm vụ.',
        ProfileStatus = 'APPROVED'
    WHERE EmployeeCode = 'CB01000';

    -- 8. CẬP NHẬT TRƯỞNG PHÒNG TCCB (CB05000 - Trần Văn Hùng)
    UPDATE EmployeeProfiles
    SET BirthName = N'Trần Văn Hùng',
        BirthPlace = N'TP. Cần Thơ',
        Hometown = N'Huyện Châu Thành, Tỉnh Hậu Giang',
        PermanentAddress = N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Chuyên viên tổ chức',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Trưởng Phòng Tổ chức Cán bộ',
        MainDuty = N'Tham mưu giúp Ban Giám hiệu về công tác quy hoạch, tuyển dụng, điều chuyển, bổ nhiệm, thi đua khen thưởng và chế độ chính sách toàn trường',
        CivilServiceRank = N'Giảng viên cao cấp (hạng I)',
        HighestQualification = N'Phó Giáo sư, Tiến sĩ Quản lý Giáo dục',
        PoliticalTheory = N'Cao cấp',
        StateManagementLevel = N'Chuyên viên cao cấp',
        ForeignLanguage = N'Tiếng Anh B2 (IELTS 6.5)',
        ComputerSkill = N'Chuẩn kỹ năng CNTT nâng cao',
        Rewards = N'Huân chương Lao động hạng Nhì (2023), Bằng khen của Thủ tướng Chính phủ (2020)',
        Discipline = N'Không',
        AgencyAssessment = N'Cán bộ lãnh đạo trung kiên, nắm vững pháp luật viên chức, công tâm, mẫn cán, hoàn thành xuất sắc nhiệm vụ.',
        ProfileStatus = 'APPROVED'
    WHERE EmployeeCode = 'CB05000';

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    ROLLBACK TRANSACTION;
    THROW;
END CATCH;
"@

$cmd = $conn.CreateCommand()
$cmd.CommandText = $sql
$result = $cmd.ExecuteNonQuery()
Write-Host "THÀNH CÔNG! ĐÃ CẬP NHẬT DỮ LIỆU UNICODE CHUẨN XÁC!"
$conn.Close()
