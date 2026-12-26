package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.StaffRecordDTO;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.Collections;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class StaffRecordServiceImplTest {

    @Mock
    private EmployeeProfileService employeeProfileService;

    @Mock
    private TrainingHistoryService trainingHistoryService;

    @Mock
    private WorkHistoryService workHistoryService;

    @Mock
    private PositionHistoryService positionHistoryService;

    @Mock
    private ForeignLanguageService foreignLanguageService;

    @Mock
    private FamilyRelationService familyRelationService;

    @Mock
    private ProfileAttachmentService profileAttachmentService;

    @Mock
    private SalaryHistoryService salaryHistoryService;

    @Mock
    private DisciplineAndRewardService disciplineAndRewardService;

    @Mock
    private EmployeeAccess employeeAccess;

    private StaffRecordServiceImpl staffRecordService;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        staffRecordService = new StaffRecordServiceImpl(
                employeeProfileService,
                trainingHistoryService,
                workHistoryService,
                positionHistoryService,
                foreignLanguageService,
                familyRelationService,
                profileAttachmentService,
                salaryHistoryService,
                disciplineAndRewardService,
                employeeAccess
        );
    }


    @Test
    @DisplayName("Lấy hồ sơ lý lịch viên chức tổng hợp thành công khi có quyền")
    void getStaffRecord_Success() {
        EmployeeProfileDTO mockProfile = EmployeeProfileDTO.builder()
                .employeeId(10)
                .birthName("Nguyễn Thị Lan Anh")
                .currentPosition("Chuyên viên chính")
                .build();

        when(employeeAccess.canView(10)).thenReturn(true);
        when(employeeProfileService.getById(10)).thenReturn(mockProfile);
        when(trainingHistoryService.getByEmployeeId(10)).thenReturn(Collections.emptyList());
        when(workHistoryService.getByEmployeeId(10)).thenReturn(Collections.emptyList());
        when(positionHistoryService.getByEmployeeId(10)).thenReturn(Collections.emptyList());
        when(foreignLanguageService.getByEmployeeId(10)).thenReturn(Collections.emptyList());
        when(familyRelationService.getByEmployeeId(10)).thenReturn(Collections.emptyList());
        when(profileAttachmentService.getByEmployeeId(10)).thenReturn(Collections.emptyList());

        StaffRecordDTO result = staffRecordService.getStaffRecord(10);

        assertNotNull(result);
        assertEquals("Nguyễn Thị Lan Anh", result.getProfile().getBirthName());
        verify(employeeProfileService).getById(10);
        verify(trainingHistoryService).getByEmployeeId(10);
    }

    @Test
    @DisplayName("Lấy hồ sơ lý lịch viên chức ném ngoại lệ khi không có quyền")
    void getStaffRecord_Forbidden() {
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> staffRecordService.getStaffRecord(10));
    }
}
