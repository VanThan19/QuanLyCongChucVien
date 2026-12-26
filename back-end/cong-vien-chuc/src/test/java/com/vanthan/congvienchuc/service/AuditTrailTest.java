package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import com.vanthan.congvienchuc.dto.request.SaveSalaryHistoryRequest;
import com.vanthan.congvienchuc.entity.AuditLog;
import com.vanthan.congvienchuc.entity.Contract;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.SalaryHistory;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.AuditLogRepository;
import com.vanthan.congvienchuc.repository.ContractRepository;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.SalaryHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** Thêm, sửa, xóa lương, hợp đồng, khen thưởng - kỷ luật đều để lại nhật ký kèm người làm, nội dung cũ và mới. */
@ExtendWith(MockitoExtension.class)
class AuditTrailTest {

    @Mock private AuditLogRepository auditLogRepository;
    @Mock private UserRepository userRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private SalaryHistoryRepository salaryRepository;
    @Mock private ContractRepository contractRepository;
    @Mock private DisciplineAndRewardRepository disciplineRepository;

    private final LocalDate start = LocalDate.of(2026, 3, 1);
    private AuditLogService auditLogService;

    @BeforeEach
    void setUp() {
        auditLogService = new AuditLogServiceImpl(auditLogRepository, userRepository, employeeAccess);
        lenient().when(profileRepository.findById(1)).thenReturn(Optional.of(EmployeeProfile.builder().employeeId(1)
                .employeeCode("CB001").birthName("Nguyễn Văn A").staffCategory(StaffCategory.VIEN_CHUC).build()));
        CustomUserDetails officer = new CustomUserDetails(User.builder().userId(77).username("hr").fullName("HR").active(true)
                .roles(Set.of(Role.builder().roleId(2).roleCode("HR_OFFICER").roleName("x").active(true).build())).build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(officer, null, officer.getAuthorities()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    /** Đủ ba dòng thêm, sửa, xóa của đúng đối tượng và đúng người làm. */
    private List<AuditLog> logs(String entityName, String entityId) {
        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository, times(3)).save(captor.capture());
        List<AuditLog> logs = captor.getAllValues();
        assertEquals(List.of("CREATE", "UPDATE", "DELETE"), logs.stream().map(AuditLog::getActionName).toList());
        for (AuditLog log : logs) {
            assertEquals(77, log.getUserId());
            assertEquals(entityName, log.getEntityName());
            assertEquals(entityId, log.getEntityId());
        }
        assertNull(logs.get(0).getOldData());
        assertEquals(logs.get(0).getNewData(), logs.get(1).getOldData());
        assertEquals(logs.get(1).getNewData(), logs.get(2).getOldData());
        assertNull(logs.get(2).getNewData());
        return logs;
    }

    private SaveSalaryHistoryRequest salary(String grade, String coefficient) {
        SaveSalaryHistoryRequest request = new SaveSalaryHistoryRequest();
        request.setEmployeeId(1);
        request.setMonthYear(start);
        request.setRankCode("V.07.01.03");
        request.setGrade(grade);
        request.setCoefficient(new BigDecimal(coefficient));
        request.setDecisionNumber("12/QĐ");
        return request;
    }

    @Test
    @DisplayName("Lương")
    void salaryChanges() {
        SalaryHistoryServiceImpl service = new SalaryHistoryServiceImpl(salaryRepository, profileRepository, unitRepository,
                disciplineRepository,
                org.mockito.Mockito.mock(com.vanthan.congvienchuc.repository.StaffEvaluationRepository.class), employeeAccess, auditLogService);
        lenient().when(salaryRepository.save(any())).thenAnswer(call -> {
            SalaryHistory row = call.getArgument(0);
            row.setSalaryHistoryId(9);
            lenient().when(salaryRepository.findById(9)).thenReturn(Optional.of(row));
            return row;
        });

        service.saveSalaryHistory(salary("Bậc 2", "2.67"));
        service.updateSalaryHistory(9, salary("Bậc 3", "3.00"));
        service.deleteSalaryHistory(9);

        List<AuditLog> logs = logs("SalaryHistory", "9");
        assertEquals("CB001 Nguyễn Văn A: ngạch V.07.01.03, Bậc 2, hệ số 2.67, hưởng từ 01/03/2026, QĐ số 12/QĐ",
                logs.get(0).getNewData());
        assertEquals("CB001 Nguyễn Văn A: ngạch V.07.01.03, Bậc 3, hệ số 3.00, hưởng từ 01/03/2026, QĐ số 12/QĐ",
                logs.get(1).getNewData());
    }

    private SaveContractRequest contract(LocalDate end) {
        SaveContractRequest request = new SaveContractRequest();
        request.setEmployeeId(1);
        request.setContractNumber("5/HĐ");
        request.setContractType("XAC_DINH_THOI_HAN");
        request.setSignDate(start);
        request.setEffectiveDate(start);
        request.setExpirationDate(end);
        request.setStatus("ACTIVE");
        return request;
    }

    @Test
    @DisplayName("Hợp đồng")
    void contractChanges() {
        ContractServiceImpl service = new ContractServiceImpl(contractRepository, profileRepository, unitRepository,
                employeeAccess, auditLogService);
        lenient().when(contractRepository.save(any())).thenAnswer(call -> {
            Contract row = call.getArgument(0);
            row.setContractId(9);
            lenient().when(contractRepository.findById(9)).thenReturn(Optional.of(row));
            return row;
        });

        service.saveContract(contract(start.plusMonths(12)));
        service.updateContract(9, contract(start.plusMonths(24)));
        service.deleteContract(9);

        assertEquals("CB001 Nguyễn Văn A: hợp đồng số 5/HĐ, loại XAC_DINH_THOI_HAN, từ 01/03/2026, đến 01/03/2028, trạng thái ACTIVE",
                logs("Contract", "9").get(1).getNewData());
    }

    private SaveDisciplineAndRewardRequest discipline(String category) {
        return SaveDisciplineAndRewardRequest.builder().employeeId(1).recordType("DISCIPLINE").category(category)
                .decisionNumber("7/QĐ").decisionDate(start).effectiveDate(start).reason("đi muộn").build();
    }

    @Test
    @DisplayName("Khen thưởng, kỷ luật")
    void disciplineChanges() {
        DisciplineAndRewardServiceImpl service = new DisciplineAndRewardServiceImpl(disciplineRepository, profileRepository,
                unitRepository, employeeAccess, auditLogService);
        lenient().when(disciplineRepository.save(any())).thenAnswer(call -> {
            DisciplineAndReward row = call.getArgument(0);
            row.setRecordId(9);
            lenient().when(disciplineRepository.findById(9)).thenReturn(Optional.of(row));
            return row;
        });

        service.save(discipline("Khiển trách"));
        service.update(9, discipline("Cảnh cáo"));
        service.delete(9);

        assertEquals("CB001 Nguyễn Văn A: kỷ luật Cảnh cáo, QĐ số 7/QĐ, hiệu lực từ 01/03/2026, đến 01/03/2027, lý do: đi muộn",
                logs("DisciplineAndReward", "9").get(1).getNewData());
    }
}
