package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.response.FamilyRelationDTO;
import com.vanthan.congvienchuc.dto.response.ForeignLanguageDTO;
import com.vanthan.congvienchuc.dto.response.PositionHistoryDTO;
import com.vanthan.congvienchuc.dto.response.ProfileAttachmentDTO;
import com.vanthan.congvienchuc.dto.response.SalaryHistoryDTO;
import com.vanthan.congvienchuc.dto.response.StaffRecordDTO;
import com.vanthan.congvienchuc.dto.response.TrainingHistoryDTO;
import com.vanthan.congvienchuc.dto.response.WorkHistoryDTO;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StaffRecordServiceImpl implements StaffRecordService {

    private final EmployeeProfileService employeeProfileService;
    private final TrainingHistoryService trainingHistoryService;
    private final WorkHistoryService workHistoryService;
    private final PositionHistoryService positionHistoryService;
    private final ForeignLanguageService foreignLanguageService;
    private final FamilyRelationService familyRelationService;
    private final ProfileAttachmentService profileAttachmentService;
    private final SalaryHistoryService salaryHistoryService;
    private final DisciplineAndRewardService disciplineAndRewardService;
    private final EmployeeAccess employeeAccess;

    public StaffRecordServiceImpl(
            EmployeeProfileService employeeProfileService,
            TrainingHistoryService trainingHistoryService,
            WorkHistoryService workHistoryService,
            PositionHistoryService positionHistoryService,
            ForeignLanguageService foreignLanguageService,
            FamilyRelationService familyRelationService,
            ProfileAttachmentService profileAttachmentService,
            SalaryHistoryService salaryHistoryService,
            DisciplineAndRewardService disciplineAndRewardService,
            EmployeeAccess employeeAccess) {
        this.employeeProfileService = employeeProfileService;
        this.trainingHistoryService = trainingHistoryService;
        this.workHistoryService = workHistoryService;
        this.positionHistoryService = positionHistoryService;
        this.foreignLanguageService = foreignLanguageService;
        this.familyRelationService = familyRelationService;
        this.profileAttachmentService = profileAttachmentService;
        this.salaryHistoryService = salaryHistoryService;
        this.disciplineAndRewardService = disciplineAndRewardService;
        this.employeeAccess = employeeAccess;
    }


    @Override
    public StaffRecordDTO getStaffRecord(Integer employeeId) {
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem lý lịch viên chức của cán bộ này");
        }

        EmployeeProfileDTO profile = employeeProfileService.getById(employeeId);
        List<TrainingHistoryDTO> trainings = trainingHistoryService.getByEmployeeId(employeeId);
        List<WorkHistoryDTO> workHistories = workHistoryService.getByEmployeeId(employeeId);
        List<PositionHistoryDTO> positionHistories = positionHistoryService.getByEmployeeId(employeeId);
        List<ForeignLanguageDTO> foreignLanguages = foreignLanguageService.getByEmployeeId(employeeId);
        List<FamilyRelationDTO> familyRelations = familyRelationService.getByEmployeeId(employeeId);
        List<ProfileAttachmentDTO> attachments = profileAttachmentService.getByEmployeeId(employeeId);
        List<SalaryHistoryDTO> salaryHistories = salaryHistoryService.getSalaryHistoriesByEmployeeId(employeeId);

        return StaffRecordDTO.builder()
                .profile(profile)
                .trainings(trainings)
                .workHistories(workHistories)
                .positionHistories(positionHistories)
                .foreignLanguages(foreignLanguages)
                .familyRelations(familyRelations)
                .attachments(attachments)
                .salaryHistories(salaryHistories)
                .disciplineAndRewards(disciplineAndRewardService.getByEmployeeId(employeeId))
                .build();
    }
}
