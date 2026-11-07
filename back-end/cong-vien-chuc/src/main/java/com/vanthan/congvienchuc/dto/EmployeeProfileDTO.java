package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.ProfileStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu hồ sơ cán bộ trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeProfileDTO {

    private Integer employeeId;
    private Integer unitId;
    private String employeeCode;
    private String birthName;
    private String otherName;
    private LocalDate dateOfBirth;
    private String gender;
    private String birthPlace;
    private String hometown;
    private String ethnicity;
    private String religion;
    private String permanentAddress;
    private String currentAddress;
    private String recruitmentOccupation;
    private LocalDate recruitmentDate;
    private String recruitmentAgency;
    private String currentPosition;
    private LocalDate appointmentDate;
    private String mainDuty;
    private String civilServiceRank;
    private LocalDate rankAppointmentDate;
    private String rankCode;
    private String educationLevel;
    private String highestQualification;
    private String politicalTheory;
    private String stateManagementLevel;
    private String foreignLanguage;
    private String computerSkill;
    private LocalDate partyJoinDate;
    private LocalDate officialPartyDate;
    private String socialOrganizationHistory;
    private LocalDate militaryEnlistmentDate;
    private LocalDate militaryDischargeDate;
    private String highestMilitaryRank;
    private String highestHonorTitle;
    private String workStrengths;
    private String rewards;
    private String discipline;
    private String healthStatus;
    private BigDecimal heightCm;
    private BigDecimal weightKg;
    private String bloodType;
    private String warInvalidCategory;
    private String policyFamilyStatus;
    private String identityNumber;
    private LocalDate identityIssueDate;
    private String socialInsuranceNumber;
    private String portraitPhoto;
    private String personalHistory;
    private String foreignRelationsHistory;
    private String foreignRelativesHistory;
    private String agencyAssessment;
    private ProfileStatus profileStatus;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer createdBy;
    private Integer updatedBy;

    /**
     * Getter/setter viết tay để JSON dùng đúng tên isDeleted.
     * Lombok với field boolean bắt đầu bằng "is" sẽ sinh property "deleted".
     */
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private boolean isDeleted;

    private LocalDateTime deletedAt;

    public boolean getIsDeleted() {
        return isDeleted;
    }

    public void setIsDeleted(boolean isDeleted) {
        this.isDeleted = isDeleted;
    }
}
