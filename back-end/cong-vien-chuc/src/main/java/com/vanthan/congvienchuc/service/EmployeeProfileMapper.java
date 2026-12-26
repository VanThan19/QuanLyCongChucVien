package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import org.springframework.stereotype.Component;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Chuyển đổi giữa entity và DTO. Chuỗi trống được lưu thành null.
 */
@Component
public class EmployeeProfileMapper {

    public EmployeeProfileDTO toDto(EmployeeProfile entity) {
        boolean windowActive = entity.getEditWindowUntil() != null
                && entity.getEditWindowUntil().isAfter(LocalDateTime.now());
        Long remainingHours = null;
        Long remainingDays = null;
        if (windowActive) {
            Duration duration = Duration.between(LocalDateTime.now(), entity.getEditWindowUntil());
            remainingHours = Math.max(0, duration.toHours());
            remainingDays = Math.max(0, duration.toDays());
        }

        return EmployeeProfileDTO.builder()
                .employeeId(entity.getEmployeeId())
                .contentVersion(ProfileSnapshot.version(entity))
                .unitId(entity.getUnitId())
                .employeeCode(entity.getEmployeeCode())
                .birthName(entity.getBirthName())
                .otherName(entity.getOtherName())
                .dateOfBirth(entity.getDateOfBirth())
                .gender(entity.getGender())
                .birthPlace(entity.getBirthPlace())
                .hometown(entity.getHometown())
                .ethnicity(entity.getEthnicity())
                .religion(entity.getReligion())
                .permanentAddress(entity.getPermanentAddress())
                .currentAddress(entity.getCurrentAddress())
                .recruitmentOccupation(entity.getRecruitmentOccupation())
                .recruitmentDate(entity.getRecruitmentDate())
                .recruitmentAgency(entity.getRecruitmentAgency())
                .currentPosition(entity.getCurrentPosition())
                .appointmentDate(entity.getAppointmentDate())
                .mainDuty(entity.getMainDuty())
                .civilServiceRank(entity.getCivilServiceRank())
                .rankAppointmentDate(entity.getRankAppointmentDate())
                .rankCode(entity.getRankCode())
                .staffCategory(entity.getStaffCategory())
                .educationLevel(entity.getEducationLevel())
                .highestQualification(entity.getHighestQualification())
                .politicalTheory(entity.getPoliticalTheory())
                .stateManagementLevel(entity.getStateManagementLevel())
                .foreignLanguage(entity.getForeignLanguage())
                .computerSkill(entity.getComputerSkill())
                .partyJoinDate(entity.getPartyJoinDate())
                .officialPartyDate(entity.getOfficialPartyDate())
                .socialOrganizationHistory(entity.getSocialOrganizationHistory())
                .militaryEnlistmentDate(entity.getMilitaryEnlistmentDate())
                .militaryDischargeDate(entity.getMilitaryDischargeDate())
                .highestMilitaryRank(entity.getHighestMilitaryRank())
                .highestHonorTitle(entity.getHighestHonorTitle())
                .workStrengths(entity.getWorkStrengths())
                .rewards(entity.getRewards())
                .discipline(entity.getDiscipline())
                .healthStatus(entity.getHealthStatus())
                .heightCm(entity.getHeightCm())
                .weightKg(entity.getWeightKg())
                .bloodType(entity.getBloodType())
                .warInvalidCategory(entity.getWarInvalidCategory())
                .policyFamilyStatus(entity.getPolicyFamilyStatus())
                .identityNumber(entity.getIdentityNumber())
                .identityIssueDate(entity.getIdentityIssueDate())
                .socialInsuranceNumber(entity.getSocialInsuranceNumber())
                .portraitPhoto(entity.getPortraitPhoto())
                .personalHistory(entity.getPersonalHistory())
                .foreignRelationsHistory(entity.getForeignRelationsHistory())
                .foreignRelativesHistory(entity.getForeignRelativesHistory())
                .agencyAssessment(entity.getAgencyAssessment())
                .profileStatus(entity.getProfileStatus())
                .editWindowUntil(entity.getEditWindowUntil())
                .editUnlockedBy(entity.getEditUnlockedBy())
                .editUnlockReason(entity.getEditUnlockReason())
                .isEditWindowActive(windowActive)
                .remainingHours(remainingHours)
                .remainingDays(remainingDays)
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .createdBy(entity.getCreatedBy())
                .updatedBy(entity.getUpdatedBy())
                .isDeleted(entity.isDeleted())
                .deletedAt(entity.getDeletedAt())
                .build();
    }

    public EmployeeProfile toEntity(EmployeeProfileRequest request) {
        return EmployeeProfile.builder()
                .unitId(request.getUnitId())
                .employeeCode(clean(request.getEmployeeCode()))
                .birthName(clean(request.getBirthName()))
                .otherName(clean(request.getOtherName()))
                .dateOfBirth(request.getDateOfBirth())
                .gender(clean(request.getGender()))
                .birthPlace(clean(request.getBirthPlace()))
                .hometown(clean(request.getHometown()))
                .ethnicity(clean(request.getEthnicity()))
                .religion(clean(request.getReligion()))
                .permanentAddress(clean(request.getPermanentAddress()))
                .currentAddress(clean(request.getCurrentAddress()))
                .recruitmentOccupation(clean(request.getRecruitmentOccupation()))
                .recruitmentDate(request.getRecruitmentDate())
                .recruitmentAgency(clean(request.getRecruitmentAgency()))
                .currentPosition(clean(request.getCurrentPosition()))
                .appointmentDate(request.getAppointmentDate())
                .mainDuty(clean(request.getMainDuty()))
                .civilServiceRank(clean(request.getCivilServiceRank()))
                .rankAppointmentDate(request.getRankAppointmentDate())
                .rankCode(clean(request.getRankCode()))
                .staffCategory(request.getStaffCategory())
                .educationLevel(clean(request.getEducationLevel()))
                .highestQualification(clean(request.getHighestQualification()))
                .politicalTheory(clean(request.getPoliticalTheory()))
                .stateManagementLevel(clean(request.getStateManagementLevel()))
                .foreignLanguage(clean(request.getForeignLanguage()))
                .computerSkill(clean(request.getComputerSkill()))
                .partyJoinDate(request.getPartyJoinDate())
                .officialPartyDate(request.getOfficialPartyDate())
                .socialOrganizationHistory(clean(request.getSocialOrganizationHistory()))
                .militaryEnlistmentDate(request.getMilitaryEnlistmentDate())
                .militaryDischargeDate(request.getMilitaryDischargeDate())
                .highestMilitaryRank(clean(request.getHighestMilitaryRank()))
                .highestHonorTitle(clean(request.getHighestHonorTitle()))
                .workStrengths(clean(request.getWorkStrengths()))
                .rewards(clean(request.getRewards()))
                .discipline(clean(request.getDiscipline()))
                .healthStatus(clean(request.getHealthStatus()))
                .heightCm(request.getHeightCm())
                .weightKg(request.getWeightKg())
                .bloodType(clean(request.getBloodType()))
                .warInvalidCategory(clean(request.getWarInvalidCategory()))
                .policyFamilyStatus(clean(request.getPolicyFamilyStatus()))
                .identityNumber(clean(request.getIdentityNumber()))
                .identityIssueDate(request.getIdentityIssueDate())
                .socialInsuranceNumber(clean(request.getSocialInsuranceNumber()))
                .portraitPhoto(clean(request.getPortraitPhoto()))
                .personalHistory(clean(request.getPersonalHistory()))
                .foreignRelationsHistory(clean(request.getForeignRelationsHistory()))
                .foreignRelativesHistory(clean(request.getForeignRelativesHistory()))
                .agencyAssessment(clean(request.getAgencyAssessment()))
                .profileStatus(ProfileStatus.DRAFT)
                .deleted(false)
                .build();
    }

    /** PUT thay toàn bộ trường nghiệp vụ. Không đụng cờ xóa, người tạo và trạng thái hồ sơ. */
    public void updateEntity(EmployeeProfile entity, EmployeeProfileRequest request) {
        entity.setUnitId(request.getUnitId());
        entity.setEmployeeCode(clean(request.getEmployeeCode()));
        entity.setBirthName(clean(request.getBirthName()));
        entity.setOtherName(clean(request.getOtherName()));
        entity.setDateOfBirth(request.getDateOfBirth());
        entity.setGender(clean(request.getGender()));
        entity.setBirthPlace(clean(request.getBirthPlace()));
        entity.setHometown(clean(request.getHometown()));
        entity.setEthnicity(clean(request.getEthnicity()));
        entity.setReligion(clean(request.getReligion()));
        entity.setPermanentAddress(clean(request.getPermanentAddress()));
        entity.setCurrentAddress(clean(request.getCurrentAddress()));
        entity.setRecruitmentOccupation(clean(request.getRecruitmentOccupation()));
        entity.setRecruitmentDate(request.getRecruitmentDate());
        entity.setRecruitmentAgency(clean(request.getRecruitmentAgency()));
        entity.setCurrentPosition(clean(request.getCurrentPosition()));
        entity.setAppointmentDate(request.getAppointmentDate());
        entity.setMainDuty(clean(request.getMainDuty()));
        entity.setCivilServiceRank(clean(request.getCivilServiceRank()));
        entity.setRankAppointmentDate(request.getRankAppointmentDate());
        entity.setRankCode(clean(request.getRankCode()));
        entity.setStaffCategory(request.getStaffCategory());
        entity.setEducationLevel(clean(request.getEducationLevel()));
        entity.setHighestQualification(clean(request.getHighestQualification()));
        entity.setPoliticalTheory(clean(request.getPoliticalTheory()));
        entity.setStateManagementLevel(clean(request.getStateManagementLevel()));
        entity.setForeignLanguage(clean(request.getForeignLanguage()));
        entity.setComputerSkill(clean(request.getComputerSkill()));
        entity.setPartyJoinDate(request.getPartyJoinDate());
        entity.setOfficialPartyDate(request.getOfficialPartyDate());
        entity.setSocialOrganizationHistory(clean(request.getSocialOrganizationHistory()));
        entity.setMilitaryEnlistmentDate(request.getMilitaryEnlistmentDate());
        entity.setMilitaryDischargeDate(request.getMilitaryDischargeDate());
        entity.setHighestMilitaryRank(clean(request.getHighestMilitaryRank()));
        entity.setHighestHonorTitle(clean(request.getHighestHonorTitle()));
        entity.setWorkStrengths(clean(request.getWorkStrengths()));
        entity.setRewards(clean(request.getRewards()));
        entity.setDiscipline(clean(request.getDiscipline()));
        entity.setHealthStatus(clean(request.getHealthStatus()));
        entity.setHeightCm(request.getHeightCm());
        entity.setWeightKg(request.getWeightKg());
        entity.setBloodType(clean(request.getBloodType()));
        entity.setWarInvalidCategory(clean(request.getWarInvalidCategory()));
        entity.setPolicyFamilyStatus(clean(request.getPolicyFamilyStatus()));
        entity.setIdentityNumber(clean(request.getIdentityNumber()));
        entity.setIdentityIssueDate(request.getIdentityIssueDate());
        entity.setSocialInsuranceNumber(clean(request.getSocialInsuranceNumber()));
        entity.setPortraitPhoto(clean(request.getPortraitPhoto()));
        entity.setPersonalHistory(clean(request.getPersonalHistory()));
        entity.setForeignRelationsHistory(clean(request.getForeignRelationsHistory()));
        entity.setForeignRelativesHistory(clean(request.getForeignRelativesHistory()));
        entity.setAgencyAssessment(clean(request.getAgencyAssessment()));
    }

    private String clean(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
