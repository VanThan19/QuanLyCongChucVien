package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import com.vanthan.congvienchuc.dto.request.SaveSalaryHistoryRequest;
import com.vanthan.congvienchuc.entity.Contract;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.SalaryHistory;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.ContractRepository;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.SalaryHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** Cán bộ nhân sự không tự ghi lương, hợp đồng, khen thưởng cho mình. Ngạch trên hồ sơ theo mốc lương mới nhất. */
@ExtendWith(MockitoExtension.class)
class OwnRecordAndRankSyncTest {

    private static final int OWN = 1;
    private static final int OTHER = 2;

    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private SalaryHistoryRepository salaryRepository;
    @Mock private ContractRepository contractRepository;
    @Mock private DisciplineAndRewardRepository disciplineRepository;
    @Mock private AuditLogService auditLogService;

    private final List<SalaryHistory> salaries = new ArrayList<>();
    private EmployeeProfile other;
    private SalaryHistoryServiceImpl salaryService;
    private ContractServiceImpl contractService;
    private DisciplineAndRewardServiceImpl disciplineService;

    @BeforeEach
    void setUp() {
        EmployeeAccess access = new EmployeeAccess(linkRepository, profileRepository);
        salaryService = new SalaryHistoryServiceImpl(salaryRepository, profileRepository, unitRepository, disciplineRepository,
                org.mockito.Mockito.mock(com.vanthan.congvienchuc.repository.StaffEvaluationRepository.class), access, auditLogService);
        contractService = new ContractServiceImpl(contractRepository, profileRepository, unitRepository, access, auditLogService);
        disciplineService = new DisciplineAndRewardServiceImpl(disciplineRepository, profileRepository, unitRepository, access, auditLogService);

        other = profile(OTHER);
        lenient().when(profileRepository.findById(OWN)).thenReturn(Optional.of(profile(OWN)));
        lenient().when(profileRepository.findById(OTHER)).thenReturn(Optional.of(other));
        lenient().when(salaryRepository.save(any())).thenAnswer(call -> {
            SalaryHistory row = call.getArgument(0);
            if (row.getSalaryHistoryId() == null) {
                row.setSalaryHistoryId(salaries.size() + 1);
                salaries.add(row);
            }
            return row;
        });
        lenient().doAnswer(call -> salaries.remove(call.<SalaryHistory>getArgument(0))).when(salaryRepository).delete(any());
        lenient().when(salaryRepository.findById(any())).thenAnswer(call -> salaries.stream()
                .filter(row -> row.getSalaryHistoryId().equals(call.getArgument(0))).findFirst());
        lenient().when(salaryRepository.findByEmployeeIdOrderByMonthYearDesc(any())).thenAnswer(call -> salaries.stream()
                .filter(row -> row.getEmployeeId().equals(call.getArgument(0)))
                .sorted(Comparator.comparing(SalaryHistory::getMonthYear).reversed()).toList());
        lenient().when(contractRepository.save(any())).thenAnswer(call -> call.getArgument(0));
        lenient().when(disciplineRepository.save(any())).thenAnswer(call -> call.getArgument(0));

        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(16);
        link.setEmployeeId(OWN);
        lenient().when(linkRepository.findByUserId(16)).thenReturn(Optional.of(link));
        CustomUserDetails officer = new CustomUserDetails(User.builder().userId(16).username("nhansu").fullName("NS").active(true)
                .roles(Set.of(Role.builder().roleId(2).roleCode("HR_OFFICER").roleName("x").active(true).build())).build());
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(officer, null));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private static EmployeeProfile profile(int id) {
        return EmployeeProfile.builder().employeeId(id).employeeCode("CB00" + id).birthName("CB " + id).unitId(5)
                .staffCategory(StaffCategory.VIEN_CHUC).rankCode("V.07.01.03").civilServiceRank("Giảng viên (hạng III)")
                .rankAppointmentDate(LocalDate.of(2018, 1, 1)).build();
    }

    private SaveSalaryHistoryRequest salary(int employeeId, LocalDate from, String rankCode, String coefficient) {
        SaveSalaryHistoryRequest request = new SaveSalaryHistoryRequest();
        request.setEmployeeId(employeeId);
        request.setMonthYear(from);
        request.setRankCode(rankCode);
        request.setGrade("Bậc 1");
        request.setCoefficient(new BigDecimal(coefficient));
        return request;
    }

    private SaveContractRequest contract(int employeeId) {
        SaveContractRequest request = new SaveContractRequest();
        request.setEmployeeId(employeeId);
        request.setContractNumber("1/HĐ");
        request.setContractType("KHONG_XAC_DINH_THOI_HAN");
        request.setSignDate(LocalDate.of(2026, 1, 1));
        request.setEffectiveDate(LocalDate.of(2026, 1, 1));
        return request;
    }

    private SaveDisciplineAndRewardRequest reward(int employeeId) {
        return SaveDisciplineAndRewardRequest.builder().employeeId(employeeId).recordType("REWARD").category("Bằng khen")
                .decisionNumber("1/QĐ").decisionDate(LocalDate.of(2026, 1, 1)).effectiveDate(LocalDate.of(2026, 1, 1)).build();
    }

    @Test
    @DisplayName("Không tự thêm lương, hợp đồng, khen thưởng cho mình nhưng ghi cho người khác được")
    void cannotCreateOwnRecords() {
        LocalDate from = LocalDate.of(2026, 1, 1);
        SaveSalaryHistoryRequest ownSalary = salary(OWN, from, "V.07.01.03", "6.20");
        SaveContractRequest ownContract = contract(OWN);
        SaveDisciplineAndRewardRequest ownReward = reward(OWN);
        assertThrows(ForbiddenException.class, () -> salaryService.saveSalaryHistory(ownSalary));
        assertThrows(ForbiddenException.class, () -> contractService.saveContract(ownContract));
        assertThrows(ForbiddenException.class, () -> disciplineService.save(ownReward));
        verify(auditLogService, never()).logByCurrentUser(any(), any(), any(), any(), any());

        assertDoesNotThrow(() -> salaryService.saveSalaryHistory(salary(OTHER, from, "V.07.01.03", "2.34")));
        assertDoesNotThrow(() -> contractService.saveContract(contract(OTHER)));
        assertDoesNotThrow(() -> disciplineService.save(reward(OTHER)));
    }

    @Test
    @DisplayName("Không sửa, xóa dòng của mình và không chuyển dòng của người khác thành của mình")
    void cannotChangeOwnRecords() {
        salaries.add(SalaryHistory.builder().salaryHistoryId(1).employeeId(OWN).monthYear(LocalDate.of(2024, 1, 1)).build());
        SaveSalaryHistoryRequest edit = salary(OWN, LocalDate.of(2024, 1, 1), "V.07.01.03", "6.20");
        assertThrows(ForbiddenException.class, () -> salaryService.updateSalaryHistory(1, edit));
        assertThrows(ForbiddenException.class, () -> salaryService.deleteSalaryHistory(1));

        lenient().when(contractRepository.findById(8)).thenReturn(Optional.of(Contract.builder().contractId(8).employeeId(OTHER).build()));
        lenient().when(contractRepository.findById(9)).thenReturn(Optional.of(Contract.builder().contractId(9).employeeId(OWN).build()));
        SaveContractRequest toMe = contract(OWN);
        SaveContractRequest awayFromMe = contract(OTHER);
        assertThrows(ForbiddenException.class, () -> contractService.updateContract(8, toMe));
        assertThrows(ForbiddenException.class, () -> contractService.updateContract(9, awayFromMe));
        assertThrows(ForbiddenException.class, () -> contractService.deleteContract(9));

        lenient().when(disciplineRepository.findById(9)).thenReturn(Optional.of(
                DisciplineAndReward.builder().recordId(9).employeeId(OWN).recordType("DISCIPLINE").build()));
        SaveDisciplineAndRewardRequest away = reward(OTHER);
        assertThrows(ForbiddenException.class, () -> disciplineService.update(9, away));
        assertThrows(ForbiddenException.class, () -> disciplineService.delete(9));
    }

    @Test
    @DisplayName("Mốc lương mới nhất đổi ngạch thì ngạch trên hồ sơ đổi theo, xóa mốc đó thì trở lại ngạch trước")
    void rankFollowsLatestSalary() {
        salaryService.saveSalaryHistory(salary(OTHER, LocalDate.of(2020, 1, 1), "V.07.01.03", "2.34"));
        assertEquals(LocalDate.of(2018, 1, 1), other.getRankAppointmentDate(), "Cùng ngạch thì hồ sơ giữ nguyên");

        salaryService.saveSalaryHistory(salary(OTHER, LocalDate.of(2026, 5, 1), "V.07.01.02", "4.40"));
        assertEquals("V.07.01.02", other.getRankCode());
        assertEquals("Giảng viên chính (Hạng II)", other.getCivilServiceRank());
        assertEquals(LocalDate.of(2026, 5, 1), other.getRankAppointmentDate());
        verify(auditLogService).logByCurrentUser(eq("UPDATE"), eq("EmployeeProfile"), eq("2"), contains("V.07.01.03"), contains("V.07.01.02"));

        salaryService.saveSalaryHistory(salary(OTHER, LocalDate.of(2015, 1, 1), "01.003", "2.34"));
        assertEquals("V.07.01.02", other.getRankCode(), "Bổ sung mốc cũ không làm đổi ngạch hiện tại");

        salaryService.deleteSalaryHistory(2);
        assertEquals("V.07.01.03", other.getRankCode());
        assertEquals("Giảng viên (Hạng III)", other.getCivilServiceRank());
    }

    @Test
    @DisplayName("Tên ngạch ghi vào hồ sơ không kèm chú thích bảng lương")
    void rankTitleWithoutSalaryNote() {
        salaryService.saveSalaryHistory(salary(OTHER, LocalDate.of(2026, 1, 1), "01.004", "1.86"));
        assertEquals("Cán sự", other.getCivilServiceRank());
    }
}
