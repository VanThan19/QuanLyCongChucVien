package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.exception.BadRequestException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Function;

/**
 * Các trường đơn của hồ sơ mà cán bộ được đề nghị cập nhật.
 * Tên trường phải khớp chính xác nhãn hoặc bí danh, không so khớp theo từ khóa,
 * để một nhóm như "Lịch sử chức vụ" không ghi nhầm vào chức vụ hiện tại.
 * Nhãn dùng chung với front-end: src/roles/employee/data/supplementFields.js
 */
enum ProfileUpdateField {

    BIRTH_NAME("Họ và tên khai sinh", true, 200, EmployeeProfile::getBirthName, EmployeeProfile::setBirthName,
            "birthName", "họ và tên", "họ tên"),
    OTHER_NAME("Tên gọi khác", false, 200, EmployeeProfile::getOtherName, EmployeeProfile::setOtherName,
            "otherName"),
    DATE_OF_BIRTH("Ngày sinh", true, EmployeeProfile::getDateOfBirth, EmployeeProfile::setDateOfBirth,
            "dateOfBirth"),
    GENDER("Giới tính", true, 20, EmployeeProfile::getGender, EmployeeProfile::setGender,
            "gender"),
    BIRTH_PLACE("Nơi sinh", false, 500, EmployeeProfile::getBirthPlace, EmployeeProfile::setBirthPlace,
            "birthPlace"),
    HOMETOWN("Quê quán", false, 500, EmployeeProfile::getHometown, EmployeeProfile::setHometown,
            "hometown"),
    ETHNICITY("Dân tộc", false, 100, EmployeeProfile::getEthnicity, EmployeeProfile::setEthnicity,
            "ethnicity"),
    RELIGION("Tôn giáo", false, 100, EmployeeProfile::getReligion, EmployeeProfile::setReligion,
            "religion"),
    PERMANENT_ADDRESS("Hộ khẩu thường trú", false, 500,
            EmployeeProfile::getPermanentAddress, EmployeeProfile::setPermanentAddress,
            "permanentAddress", "nơi đăng ký hộ khẩu thường trú", "địa chỉ thường trú"),
    CURRENT_ADDRESS("Nơi ở hiện nay", false, 500,
            EmployeeProfile::getCurrentAddress, EmployeeProfile::setCurrentAddress,
            "currentAddress", "địa chỉ liên hệ", "địa chỉ hiện nay", "địa chỉ"),
    IDENTITY_NUMBER("Số CCCD", true, 30, EmployeeProfile::getIdentityNumber, EmployeeProfile::setIdentityNumber,
            "identityNumber", "số cmnd/cccd", "số cccd/cmnd", "cccd", "cmnd"),
    IDENTITY_ISSUE_DATE("Ngày cấp CCCD", true,
            EmployeeProfile::getIdentityIssueDate, EmployeeProfile::setIdentityIssueDate,
            "identityIssueDate"),
    SOCIAL_INSURANCE_NUMBER("Số sổ BHXH", true, 50,
            EmployeeProfile::getSocialInsuranceNumber, EmployeeProfile::setSocialInsuranceNumber,
            "socialInsuranceNumber", "số bhxh", "bhxh"),
    EDUCATION_LEVEL("Trình độ giáo dục phổ thông", false, 200,
            EmployeeProfile::getEducationLevel, EmployeeProfile::setEducationLevel,
            "educationLevel"),
    HIGHEST_QUALIFICATION("Trình độ chuyên môn cao nhất", false, 300,
            EmployeeProfile::getHighestQualification, EmployeeProfile::setHighestQualification,
            "highestQualification", "trình độ chuyên môn"),
    POLITICAL_THEORY("Lý luận chính trị", false, 200,
            EmployeeProfile::getPoliticalTheory, EmployeeProfile::setPoliticalTheory,
            "politicalTheory", "trình độ lý luận chính trị"),
    STATE_MANAGEMENT("Quản lý nhà nước", false, 200,
            EmployeeProfile::getStateManagementLevel, EmployeeProfile::setStateManagementLevel,
            "stateManagementLevel"),
    COMPUTER_SKILL("Tin học", false, 300, EmployeeProfile::getComputerSkill, EmployeeProfile::setComputerSkill,
            "computerSkill"),
    PARTY_JOIN_DATE("Ngày vào Đảng", true, EmployeeProfile::getPartyJoinDate, EmployeeProfile::setPartyJoinDate,
            "partyJoinDate"),
    OFFICIAL_PARTY_DATE("Ngày vào Đảng chính thức", true,
            EmployeeProfile::getOfficialPartyDate, EmployeeProfile::setOfficialPartyDate,
            "officialPartyDate"),
    WORK_STRENGTHS("Sở trường công tác", false, 1000,
            EmployeeProfile::getWorkStrengths, EmployeeProfile::setWorkStrengths,
            "workStrengths"),
    HEALTH_STATUS("Tình trạng sức khỏe", false, 200,
            EmployeeProfile::getHealthStatus, EmployeeProfile::setHealthStatus,
            "healthStatus"),
    CURRENT_POSITION("Chức vụ hiện tại", true, 200,
            EmployeeProfile::getCurrentPosition, EmployeeProfile::setCurrentPosition,
            "currentPosition", "chức vụ"),
    RECRUITMENT_AGENCY("Cơ quan tuyển dụng", true, 300,
            EmployeeProfile::getRecruitmentAgency, EmployeeProfile::setRecruitmentAgency,
            "recruitmentAgency"),
    REWARDS("Khen thưởng", true, 20000, EmployeeProfile::getRewards, EmployeeProfile::setRewards,
            "rewards"),
    DISCIPLINE("Kỷ luật", true, 20000, EmployeeProfile::getDiscipline, EmployeeProfile::setDiscipline,
            "discipline");

    private static final Set<String> GENDERS = Set.of("Nam", "Nữ", "Khác");

    private final String label;
    private final boolean hrOnly;
    private final int maxLength;
    private final List<String> aliases;
    private final Function<EmployeeProfile, String> textGetter;
    private final BiConsumer<EmployeeProfile, String> textSetter;
    private final Function<EmployeeProfile, LocalDate> dateGetter;
    private final BiConsumer<EmployeeProfile, LocalDate> dateSetter;

    ProfileUpdateField(
            String label,
            boolean hrOnly,
            int maxLength,
            Function<EmployeeProfile, String> getter,
            BiConsumer<EmployeeProfile, String> setter,
            String... aliases) {
        this.label = label;
        this.hrOnly = hrOnly;
        this.maxLength = maxLength;
        this.aliases = List.of(aliases);
        this.textGetter = getter;
        this.textSetter = setter;
        this.dateGetter = null;
        this.dateSetter = null;
    }

    ProfileUpdateField(
            String label,
            boolean hrOnly,
            Function<EmployeeProfile, LocalDate> getter,
            BiConsumer<EmployeeProfile, LocalDate> setter,
            String... aliases) {
        this.label = label;
        this.hrOnly = hrOnly;
        this.maxLength = 10;
        this.aliases = List.of(aliases);
        this.textGetter = null;
        this.textSetter = null;
        this.dateGetter = getter;
        this.dateSetter = setter;
    }

    static Optional<ProfileUpdateField> find(String name) {
        if (name == null || name.isBlank()) {
            return Optional.empty();
        }
        String wanted = name.trim();
        return Arrays.stream(values())
                .filter(field -> field.label.equalsIgnoreCase(wanted)
                        || field.aliases.stream().anyMatch(alias -> alias.equalsIgnoreCase(wanted)))
                .findFirst();
    }

    /** Chỉ Phòng TCCB được duyệt, trưởng đơn vị không được duyệt. */
    boolean isHrOnly() {
        return hrOnly;
    }

    /** Ném BadRequestException nếu giá trị không ghi được vào hồ sơ. */
    void validate(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Vui lòng nhập nội dung cho trường \"" + label + "\"");
        }
        if (dateSetter != null) {
            parseDate(value);
            return;
        }
        if (value.trim().length() > maxLength) {
            throw new BadRequestException("Trường \"" + label + "\" tối đa " + maxLength + " ký tự");
        }
        if (this == GENDER && !GENDERS.contains(value.trim())) {
            throw new BadRequestException("Giới tính chỉ nhận Nam, Nữ hoặc Khác");
        }
    }

    /** Ghi giá trị mới vào hồ sơ và trả về giá trị cũ để lưu vết. */
    String apply(EmployeeProfile profile, String value) {
        validate(value);
        if (dateSetter != null) {
            LocalDate old = dateGetter.apply(profile);
            dateSetter.accept(profile, parseDate(value));
            return old == null ? "" : old.toString();
        }
        String old = textGetter.apply(profile);
        textSetter.accept(profile, value.trim());
        return old == null ? "" : old;
    }

    private LocalDate parseDate(String value) {
        LocalDate date;
        try {
            date = LocalDate.parse(value.trim());
        } catch (DateTimeParseException ex) {
            throw new BadRequestException(
                    "Trường \"" + label + "\" phải là ngày theo dạng năm-tháng-ngày, ví dụ 1990-05-20");
        }
        if (date.isAfter(LocalDate.now())) {
            throw new BadRequestException(
                    label.substring(0, 1).toUpperCase(Locale.ROOT) + label.substring(1)
                            + " không được lớn hơn ngày hiện tại");
        }
        return date;
    }
}
