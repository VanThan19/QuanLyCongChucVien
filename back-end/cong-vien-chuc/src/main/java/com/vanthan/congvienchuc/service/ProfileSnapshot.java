package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Nội dung hồ sơ tại một thời điểm, dạng nhãn và giá trị. Gồm đúng các trường mà nút Lưu hồ sơ ghi đè,
 * dùng để biết hồ sơ có bị người khác sửa trong lúc đang nhập hay không và để ghi nhật ký.
 */
final class ProfileSnapshot {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final int LOG_VALUE_LIMIT = 200;

    private ProfileSnapshot() {
    }

    static Map<String, String> of(EmployeeProfile e) {
        Map<String, String> fields = new LinkedHashMap<>();
        fields.put("Mã đơn vị", text(e.getUnitId()));
        fields.put("Mã cán bộ", text(e.getEmployeeCode()));
        fields.put("Họ tên khai sinh", text(e.getBirthName()));
        fields.put("Tên gọi khác", text(e.getOtherName()));
        fields.put("Ngày sinh", text(e.getDateOfBirth()));
        fields.put("Giới tính", text(e.getGender()));
        fields.put("Nơi sinh", text(e.getBirthPlace()));
        fields.put("Quê quán", text(e.getHometown()));
        fields.put("Dân tộc", text(e.getEthnicity()));
        fields.put("Tôn giáo", text(e.getReligion()));
        fields.put("Hộ khẩu thường trú", text(e.getPermanentAddress()));
        fields.put("Nơi ở hiện nay", text(e.getCurrentAddress()));
        fields.put("Nghề nghiệp khi tuyển dụng", text(e.getRecruitmentOccupation()));
        fields.put("Ngày tuyển dụng", text(e.getRecruitmentDate()));
        fields.put("Cơ quan tuyển dụng", text(e.getRecruitmentAgency()));
        fields.put("Chức vụ hiện tại", text(e.getCurrentPosition()));
        fields.put("Ngày bổ nhiệm chức vụ", text(e.getAppointmentDate()));
        fields.put("Công việc chính", text(e.getMainDuty()));
        fields.put("Loại cán bộ", text(e.getStaffCategory()));
        fields.put("Ngạch", text(e.getCivilServiceRank()));
        fields.put("Ngày bổ nhiệm ngạch", text(e.getRankAppointmentDate()));
        fields.put("Mã ngạch", text(e.getRankCode()));
        fields.put("Trình độ giáo dục phổ thông", text(e.getEducationLevel()));
        fields.put("Trình độ chuyên môn", text(e.getHighestQualification()));
        fields.put("Lý luận chính trị", text(e.getPoliticalTheory()));
        fields.put("Quản lý nhà nước", text(e.getStateManagementLevel()));
        fields.put("Ngoại ngữ", text(e.getForeignLanguage()));
        fields.put("Tin học", text(e.getComputerSkill()));
        fields.put("Ngày vào Đảng", text(e.getPartyJoinDate()));
        fields.put("Ngày chính thức vào Đảng", text(e.getOfficialPartyDate()));
        fields.put("Tổ chức chính trị - xã hội", text(e.getSocialOrganizationHistory()));
        fields.put("Ngày nhập ngũ", text(e.getMilitaryEnlistmentDate()));
        fields.put("Ngày xuất ngũ", text(e.getMilitaryDischargeDate()));
        fields.put("Quân hàm cao nhất", text(e.getHighestMilitaryRank()));
        fields.put("Danh hiệu cao nhất", text(e.getHighestHonorTitle()));
        fields.put("Sở trường công tác", text(e.getWorkStrengths()));
        fields.put("Khen thưởng", text(e.getRewards()));
        fields.put("Kỷ luật", text(e.getDiscipline()));
        fields.put("Tình trạng sức khỏe", text(e.getHealthStatus()));
        fields.put("Chiều cao", text(e.getHeightCm()));
        fields.put("Cân nặng", text(e.getWeightKg()));
        fields.put("Nhóm máu", text(e.getBloodType()));
        fields.put("Hạng thương binh", text(e.getWarInvalidCategory()));
        fields.put("Gia đình chính sách", text(e.getPolicyFamilyStatus()));
        fields.put("Số CCCD", text(e.getIdentityNumber()));
        fields.put("Ngày cấp CCCD", text(e.getIdentityIssueDate()));
        fields.put("Số sổ BHXH", text(e.getSocialInsuranceNumber()));
        fields.put("Ảnh chân dung", text(e.getPortraitPhoto()));
        fields.put("Lịch sử bản thân", text(e.getPersonalHistory()));
        fields.put("Quan hệ với tổ chức nước ngoài", text(e.getForeignRelationsHistory()));
        fields.put("Thân nhân ở nước ngoài", text(e.getForeignRelativesHistory()));
        fields.put("Nhận xét của cơ quan", text(e.getAgencyAssessment()));
        return fields;
    }

    /** Mã phiên bản của nội dung: nội dung đổi thì mã đổi. Mở cổng, nộp hay duyệt hồ sơ không làm mã đổi. */
    static String version(EmployeeProfile e) {
        return Integer.toHexString(new ArrayList<>(of(e).values()).hashCode());
    }

    /** Các trường của source có giá trị khác other. */
    static String differences(Map<String, String> source, Map<String, String> other) {
        List<String> parts = new ArrayList<>();
        source.forEach((label, value) -> {
            if (!Objects.equals(value, other.get(label))) {
                parts.add(label + ": " + shorten(value));
            }
        });
        return String.join("; ", parts);
    }

    private static String shorten(String value) {
        if (value.isEmpty()) return "(trống)";
        return value.length() <= LOG_VALUE_LIMIT ? value : value.substring(0, LOG_VALUE_LIMIT) + "…";
    }

    private static String text(Object value) {
        if (value == null) return "";
        if (value instanceof LocalDate date) return date.format(DATE_FORMAT);
        // 1.5 và 1.50 là một, số đọc từ cơ sở dữ liệu có thêm số 0 ở cuối
        if (value instanceof BigDecimal number) return number.stripTrailingZeros().toPlainString();
        return value.toString().trim();
    }
}
