package com.vanthan.congvienchuc.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Bản tổng hợp toàn bộ hồ sơ Lý lịch viên chức (Mẫu 2C-BNV/2008).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffRecordDTO {

    private EmployeeProfileDTO profile;
    private List<TrainingHistoryDTO> trainings;
    private List<WorkHistoryDTO> workHistories;
    private List<PositionHistoryDTO> positionHistories;
    private List<ForeignLanguageDTO> foreignLanguages;
    private List<FamilyRelationDTO> familyRelations;
    private List<ProfileAttachmentDTO> attachments;
    private List<SalaryHistoryDTO> salaryHistories;
    private List<DisciplineAndRewardDTO> disciplineAndRewards;
}
