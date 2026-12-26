package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Sơ yếu lý lịch cán bộ. Khớp bảng EmployeeProfiles.
 * Cột IsDeleted map với field {@code deleted} vì JPQL coi {@code is} là từ khóa.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "EmployeeProfiles",
        indexes = {
                @Index(name = "IX_EmployeeProfiles_UnitId", columnList = "UnitId"),
                @Index(name = "IX_EmployeeProfiles_BirthName", columnList = "BirthName"),
                @Index(name = "IX_EmployeeProfiles_IsDeleted", columnList = "IsDeleted")
        }
)
public class EmployeeProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "EmployeeId")
    private Integer employeeId;

    /** Đơn vị công tác. */
    @Column(name = "UnitId", nullable = false)
    private Integer unitId;

    @Column(name = "EmployeeCode", nullable = false, unique = true, length = 30)
    private String employeeCode;

    // Thông tin cá nhân
    @Column(name = "BirthName", nullable = false, length = 200)
    private String birthName;

    @Column(name = "OtherName", length = 200)
    private String otherName;

    @Column(name = "DateOfBirth")
    private LocalDate dateOfBirth;

    /** Nam, Nữ hoặc Khác. */
    @Column(name = "Gender", length = 20)
    private String gender;

    @Column(name = "BirthPlace", length = 500)
    private String birthPlace;

    @Column(name = "Hometown", length = 500)
    private String hometown;

    @Column(name = "Ethnicity", length = 100)
    private String ethnicity;

    @Column(name = "Religion", length = 100)
    private String religion;

    @Column(name = "PermanentAddress", length = 500)
    private String permanentAddress;

    @Column(name = "CurrentAddress", length = 500)
    private String currentAddress;

    // Tuyển dụng
    @Column(name = "RecruitmentOccupation", length = 200)
    private String recruitmentOccupation;

    @Column(name = "RecruitmentDate")
    private LocalDate recruitmentDate;

    @Column(name = "RecruitmentAgency", length = 300)
    private String recruitmentAgency;

    // Chức vụ hiện tại
    @Column(name = "CurrentPosition", length = 200)
    private String currentPosition;

    @Column(name = "AppointmentDate")
    private LocalDate appointmentDate;

    @Column(name = "MainDuty", length = 1000)
    private String mainDuty;

    /** Do Phòng TCCB chọn, null là chưa phân loại. */
    @Enumerated(EnumType.STRING)
    @Column(name = "StaffCategory", length = 20)
    private StaffCategory staffCategory;

    // Ngạch công chức
    @Column(name = "CivilServiceRank", length = 200)
    private String civilServiceRank;

    @Column(name = "RankAppointmentDate")
    private LocalDate rankAppointmentDate;

    @Column(name = "RankCode", length = 50)
    private String rankCode;

    // Trình độ
    @Column(name = "EducationLevel", length = 200)
    private String educationLevel;

    @Column(name = "HighestQualification", length = 300)
    private String highestQualification;

    @Column(name = "PoliticalTheory", length = 200)
    private String politicalTheory;

    @Column(name = "StateManagementLevel", length = 200)
    private String stateManagementLevel;

    @Column(name = "ForeignLanguage", length = 300)
    private String foreignLanguage;

    @Column(name = "ComputerSkill", length = 300)
    private String computerSkill;

    // Đảng và tổ chức
    @Column(name = "PartyJoinDate")
    private LocalDate partyJoinDate;

    @Column(name = "OfficialPartyDate")
    private LocalDate officialPartyDate;

    @Column(name = "SocialOrganizationHistory", columnDefinition = "NVARCHAR(MAX)")
    private String socialOrganizationHistory;

    // Nghĩa vụ quân sự
    @Column(name = "MilitaryEnlistmentDate")
    private LocalDate militaryEnlistmentDate;

    @Column(name = "MilitaryDischargeDate")
    private LocalDate militaryDischargeDate;

    @Column(name = "HighestMilitaryRank", length = 200)
    private String highestMilitaryRank;

    // Khen thưởng, kỷ luật
    @Column(name = "HighestHonorTitle", length = 300)
    private String highestHonorTitle;

    @Column(name = "WorkStrengths", length = 1000)
    private String workStrengths;

    @Column(name = "Rewards", columnDefinition = "NVARCHAR(MAX)")
    private String rewards;

    @Column(name = "Discipline", columnDefinition = "NVARCHAR(MAX)")
    private String discipline;

    // Sức khỏe
    @Column(name = "HealthStatus", length = 200)
    private String healthStatus;

    @Column(name = "HeightCm", precision = 5, scale = 2)
    private BigDecimal heightCm;

    @Column(name = "WeightKg", precision = 5, scale = 2)
    private BigDecimal weightKg;

    @Column(name = "BloodType", length = 10)
    private String bloodType;

    @Column(name = "WarInvalidCategory", length = 100)
    private String warInvalidCategory;

    @Column(name = "PolicyFamilyStatus", length = 300)
    private String policyFamilyStatus;

    // Giấy tờ
    @Column(name = "IdentityNumber", length = 30)
    private String identityNumber;

    @Column(name = "IdentityIssueDate")
    private LocalDate identityIssueDate;

    @Column(name = "SocialInsuranceNumber", length = 50)
    private String socialInsuranceNumber;

    @Column(name = "PortraitPhoto", length = 500)
    private String portraitPhoto;

    // Lý lịch
    @Column(name = "PersonalHistory", columnDefinition = "NVARCHAR(MAX)")
    private String personalHistory;

    @Column(name = "ForeignRelationsHistory", columnDefinition = "NVARCHAR(MAX)")
    private String foreignRelationsHistory;

    @Column(name = "ForeignRelativesHistory", columnDefinition = "NVARCHAR(MAX)")
    private String foreignRelativesHistory;

    @Column(name = "AgencyAssessment", columnDefinition = "NVARCHAR(MAX)")
    private String agencyAssessment;

    /** Thời hạn cho phép cán bộ cập nhật thông tin (tự động khóa sau mốc này). */
    @Column(name = "EditWindowUntil")
    private LocalDateTime editWindowUntil;

    /** ID người dùng mở quyền chỉnh sửa (Trưởng đơn vị hoặc Nhân sự/Admin). */
    @Column(name = "EditUnlockedBy")
    private Integer editUnlockedBy;

    /** Lý do mở quyền chỉnh sửa. */
    @Column(name = "EditUnlockReason", length = 255)
    private String editUnlockReason;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "ProfileStatus", nullable = false, length = 30)
    private ProfileStatus profileStatus = ProfileStatus.DRAFT;

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "UpdatedAt")
    private LocalDateTime updatedAt;

    @Column(name = "CreatedBy")
    private Integer createdBy;

    @Column(name = "UpdatedBy")
    private Integer updatedBy;

    /** Xóa mềm. true = đã xóa, không trả về ở API danh sách. */
    @Builder.Default
    @Column(name = "IsDeleted", nullable = false)
    private boolean deleted = false;

    @Column(name = "DeletedAt")
    private LocalDateTime deletedAt;

    /** RETIRED, RESIGNED hoặc MOVED_OUT khi hồ sơ rời danh sách vì cán bộ không còn làm việc. */
    @Column(name = "LeaveType", length = 20)
    private String leaveType;

    @Column(name = "LeaveDate")
    private java.time.LocalDate leaveDate;

    @Column(name = "LeaveDecisionNumber", length = 100)
    private String leaveDecisionNumber;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (profileStatus == null) {
            profileStatus = ProfileStatus.DRAFT;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
