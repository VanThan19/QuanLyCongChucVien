package com.vanthan.congvienchuc.dto.request;

import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.StaffCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu tạo hoặc cập nhật hồ sơ cán bộ.
 * Không gồm khóa, cờ xóa mềm và các cột audit.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeProfileRequest {

    /** contentVersion của lần đọc hồ sơ gần nhất. Bỏ trống thì không kiểm tra. */
    private String contentVersion;

    /** Bỏ trống khi cán bộ tự lưu hồ sơ thì hệ thống lấy đơn vị đã có. */
    @Positive(message = "Mã đơn vị phải lớn hơn 0")
    private Integer unitId;

    @NotBlank(message = "Mã cán bộ không được để trống")
    @Size(max = 30, message = "Mã cán bộ tối đa 30 ký tự")
    private String employeeCode;

    @NotBlank(message = "Họ tên khai sinh không được để trống")
    @Size(max = 200, message = "Họ tên khai sinh tối đa 200 ký tự")
    private String birthName;

    @Size(max = 200, message = "Tên gọi khác tối đa 200 ký tự")
    private String otherName;

    @PastOrPresent(message = "Ngày sinh không được lớn hơn ngày hiện tại")
    private LocalDate dateOfBirth;

    @Pattern(regexp = "Nam|Nữ|Khác", message = "Giới tính chỉ nhận Nam, Nữ hoặc Khác")
    private String gender;

    @Size(max = 500, message = "Nơi sinh tối đa 500 ký tự")
    private String birthPlace;

    @Size(max = 500, message = "Quê quán tối đa 500 ký tự")
    private String hometown;

    @Size(max = 100, message = "Dân tộc tối đa 100 ký tự")
    private String ethnicity;

    @Size(max = 100, message = "Tôn giáo tối đa 100 ký tự")
    private String religion;

    @Size(max = 500, message = "Hộ khẩu thường trú tối đa 500 ký tự")
    private String permanentAddress;

    @Size(max = 500, message = "Nơi ở hiện nay tối đa 500 ký tự")
    private String currentAddress;

    @Size(max = 200, message = "Nghề nghiệp khi tuyển dụng tối đa 200 ký tự")
    private String recruitmentOccupation;

    private LocalDate recruitmentDate;

    @Size(max = 300, message = "Cơ quan tuyển dụng tối đa 300 ký tự")
    private String recruitmentAgency;

    @Size(max = 200, message = "Chức vụ hiện tại tối đa 200 ký tự")
    private String currentPosition;

    private LocalDate appointmentDate;

    @Size(max = 1000, message = "Công việc chính tối đa 1000 ký tự")
    private String mainDuty;

    /** Chỉ Phòng TCCB đổi được, cán bộ gửi lên thì bỏ qua. */
    private StaffCategory staffCategory;

    @Size(max = 200, message = "Ngạch công chức tối đa 200 ký tự")
    private String civilServiceRank;

    private LocalDate rankAppointmentDate;

    @Size(max = 50, message = "Mã ngạch tối đa 50 ký tự")
    private String rankCode;

    @Size(max = 200, message = "Trình độ học vấn tối đa 200 ký tự")
    private String educationLevel;

    @Size(max = 300, message = "Trình độ chuyên môn cao nhất tối đa 300 ký tự")
    private String highestQualification;

    @Size(max = 200, message = "Lý luận chính trị tối đa 200 ký tự")
    private String politicalTheory;

    @Size(max = 200, message = "Quản lý nhà nước tối đa 200 ký tự")
    private String stateManagementLevel;

    @Size(max = 300, message = "Ngoại ngữ tối đa 300 ký tự")
    private String foreignLanguage;

    @Size(max = 300, message = "Tin học tối đa 300 ký tự")
    private String computerSkill;

    private LocalDate partyJoinDate;

    private LocalDate officialPartyDate;

    @Size(max = 20000, message = "Quá trình tham gia tổ chức tối đa 20000 ký tự")
    private String socialOrganizationHistory;

    private LocalDate militaryEnlistmentDate;

    private LocalDate militaryDischargeDate;

    @Size(max = 200, message = "Quân hàm cao nhất tối đa 200 ký tự")
    private String highestMilitaryRank;

    @Size(max = 300, message = "Danh hiệu cao nhất tối đa 300 ký tự")
    private String highestHonorTitle;

    @Size(max = 1000, message = "Sở trường công tác tối đa 1000 ký tự")
    private String workStrengths;

    @Size(max = 20000, message = "Khen thưởng tối đa 20000 ký tự")
    private String rewards;

    @Size(max = 20000, message = "Kỷ luật tối đa 20000 ký tự")
    private String discipline;

    @Size(max = 200, message = "Tình trạng sức khỏe tối đa 200 ký tự")
    private String healthStatus;

    @DecimalMin(value = "0.0", inclusive = false, message = "Chiều cao phải lớn hơn 0")
    @Digits(integer = 3, fraction = 2, message = "Chiều cao tối đa 3 số nguyên và 2 số thập phân")
    private BigDecimal heightCm;

    @DecimalMin(value = "0.0", inclusive = false, message = "Cân nặng phải lớn hơn 0")
    @Digits(integer = 3, fraction = 2, message = "Cân nặng tối đa 3 số nguyên và 2 số thập phân")
    private BigDecimal weightKg;

    @Size(max = 10, message = "Nhóm máu tối đa 10 ký tự")
    private String bloodType;

    @Size(max = 100, message = "Thương binh tối đa 100 ký tự")
    private String warInvalidCategory;

    @Size(max = 300, message = "Gia đình chính sách tối đa 300 ký tự")
    private String policyFamilyStatus;

    @Size(max = 30, message = "Số CCCD/CMND tối đa 30 ký tự")
    private String identityNumber;

    @PastOrPresent(message = "Ngày cấp giấy tờ không được lớn hơn ngày hiện tại")
    private LocalDate identityIssueDate;

    @Size(max = 50, message = "Số sổ BHXH tối đa 50 ký tự")
    private String socialInsuranceNumber;

    @Size(max = 500, message = "Đường dẫn ảnh tối đa 500 ký tự")
    private String portraitPhoto;

    @Size(max = 20000, message = "Lịch sử bản thân tối đa 20000 ký tự")
    private String personalHistory;

    @Size(max = 20000, message = "Quan hệ với tổ chức nước ngoài tối đa 20000 ký tự")
    private String foreignRelationsHistory;

    @Size(max = 20000, message = "Thân nhân ở nước ngoài tối đa 20000 ký tự")
    private String foreignRelativesHistory;

    @Size(max = 20000, message = "Nhận xét của cơ quan tối đa 20000 ký tự")
    private String agencyAssessment;

    /** Hệ thống bỏ qua giá trị này. Trạng thái chỉ đổi khi nộp, phê duyệt hoặc trả lại hồ sơ. */
    private ProfileStatus profileStatus;
}
