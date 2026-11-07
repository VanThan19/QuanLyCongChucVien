SET NOCOUNT ON;
BEGIN TRANSACTION;
BEGIN TRY
    -- 1. CẬP NHẬT TRƯỞNG KHOA CNTT (CB01000 - Lê Hoàng Nam)
    UPDATE EmployeeProfiles
    SET BirthName = N'Lê Hoàng Nam',
        DateOfBirth = '1975-03-20',
        Gender = N'Nam',
        BirthPlace = N'TP. Cần Thơ',
        Hometown = N'Huyện Phong Điền, TP. Cần Thơ',
        Ethnicity = N'Kinh',
        Religion = N'Không',
        PermanentAddress = N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 88 Đường 30/4, P. An Phú, Q. Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Giảng viên',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Trưởng Khoa',
        MainDuty = N'Chịu trách nhiệm toàn diện quản lý, điều hành hoạt động đào tạo, NCKH, nhân sự và tài chính của Khoa Công nghệ thông tin',
        CivilServiceRank = N'Giảng viên cao cấp (hạng I)',
        RankCode = 'V.07.01.01',
        EducationLevel = N'12/12',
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

    -- 2. CẬP NHẬT TRƯỞNG PHÒNG TCCB (CB05000 - Trần Văn Hùng)
    UPDATE EmployeeProfiles
    SET BirthName = N'Trần Văn Hùng',
        DateOfBirth = '1973-11-12',
        Gender = N'Nam',
        BirthPlace = N'TP. Cần Thơ',
        Hometown = N'Huyện Châu Thành, Tỉnh Hậu Giang',
        Ethnicity = N'Kinh',
        Religion = N'Không',
        PermanentAddress = N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
        CurrentAddress = N'Số 45 Đường Mậu Thân, P. An Hòa, Q. Ninh Kiều, TP. Cần Thơ',
        RecruitmentOccupation = N'Chuyên viên tổ chức',
        RecruitmentAgency = N'Trường Đại học Cần Thơ',
        CurrentPosition = N'Trưởng Phòng Tổ chức Cán bộ',
        MainDuty = N'Tham mưu giúp Ban Giám hiệu về công tác quy hoạch, tuyển dụng, điều chuyển, bổ nhiệm, thi đua khen thưởng và chế độ chính sách toàn trường',
        CivilServiceRank = N'Giảng viên cao cấp (hạng I)',
        RankCode = 'V.07.01.01',
        EducationLevel = N'12/12',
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

    -- 3. CẬP NHẬT LẠI USERS ĐẢM BẢO ĐỒNG BỘ 100%
    UPDATE Users SET FullName = N'PGS.TS Lê Hoàng Nam' WHERE Username = 'truongdonvi';
    UPDATE Users SET FullName = N'PGS.TS Trần Văn Hùng' WHERE Username = 'hrmanager';
    UPDATE Users SET FullName = N'TS. Nguyễn Văn Thân' WHERE Username = 'nhanvien';

    COMMIT TRANSACTION;
    PRINT N'CẬP NHẬT THÀNH CÔNG 100% CHO CẢ 2 TRƯỞNG ĐƠN VỊ!';
END TRY
BEGIN CATCH
    ROLLBACK TRANSACTION;
    PRINT N'LỖI: ' + ERROR_MESSAGE();
    THROW;
END CATCH;

