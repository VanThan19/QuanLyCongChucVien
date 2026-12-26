package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.PayRiseWarningDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.SalaryHistory;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.SalaryHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Thời gian giữ bậc tính từ ngày bắt đầu bậc, không tính lại khi chỉ ghi thêm phụ cấp. */
@ExtendWith(MockitoExtension.class)
class PayRiseClockTest {

    @Mock private SalaryHistoryRepository salaryRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private DisciplineAndRewardRepository disciplineRepository;
    @Mock private com.vanthan.congvienchuc.repository.StaffEvaluationRepository evaluationRepository;
    @Mock private EmployeeAccess employeeAccess;
    @InjectMocks private SalaryHistoryServiceImpl service;

    private final LocalDate thisMonth = LocalDate.now().withDayOfMonth(1);
    private int nextId = 1;

    @BeforeEach
    void setUp() {
        EmployeeProfile emp = EmployeeProfile.builder().employeeId(1).employeeCode("CB1").birthName("A").unitId(1)
                .civilServiceRank("Giảng viên").rankCode("V.07.01.03").build();
        lenient().when(profileRepository.findAll()).thenReturn(List.of(emp));
        lenient().when(profileRepository.findById(1)).thenReturn(Optional.of(emp));
    }

    private SalaryHistory row(LocalDate from, String rankCode, String grade, String notes) {
        return SalaryHistory.builder().salaryHistoryId(nextId++).employeeId(1).monthYear(from).rankCode(rankCode)
                .grade(grade).coefficient(new BigDecimal("3.00")).notes(notes).build();
    }

    private void history(SalaryHistory... newestFirst) {
        when(salaryRepository.findByEmployeeIdOrderByMonthYearDesc(1)).thenReturn(Stream.of(newestFirst).toList());
    }

    @Test
    @DisplayName("Ghi thêm phụ cấp giữa kỳ không làm hạn nâng lương tính lại từ đầu")
    void allowanceRow_keepsClock() {
        LocalDate gradeStart = thisMonth.minusYears(3).plusMonths(2);
        history(row(thisMonth, "V.07.01.03", "3", "Thêm phụ cấp chức vụ"),
                row(gradeStart, "V.07.01.03", "Bậc 3", null),
                row(gradeStart.minusYears(3), "V.07.01.03", "Bậc 2", null));

        List<PayRiseWarningDTO> due = service.getUpcomingPayRises(6);
        assertEquals(1, due.size());
        assertEquals(gradeStart.plusYears(3), due.get(0).getNextPayRiseDate());
        assertEquals(gradeStart, due.get(0).getCurrentEffectiveDate());
        assertEquals(gradeStart.plusYears(3), service.getSalaryHistoriesByEmployeeId(1).get(0).getNextPayRiseDate());
        assertEquals(gradeStart, service.getSalaryHistoriesByEmployeeId(1).get(2).getNextPayRiseDate());
    }

    @Test
    @DisplayName("Lên bậc, đổi ngạch hoặc hưởng vượt khung thì tính kỳ mới")
    void newGrade_restartsClock() {
        LocalDate old = thisMonth.minusYears(4);
        history(row(thisMonth, "V.07.01.03", "Bậc 4", null), row(old, "V.07.01.03", "Bậc 3", null));
        assertTrue(service.getUpcomingPayRises(6).isEmpty());
        history(row(thisMonth, "V.07.01.02", "Bậc 3", null), row(old, "V.07.01.03", "Bậc 3", null));
        assertTrue(service.getUpcomingPayRises(6).isEmpty());
        history(row(thisMonth, "V.07.01.03", "Bậc 9", "Xét hưởng phụ cấp thâm niên vượt khung"), row(old, "V.07.01.03", "Bậc 9", null));
        assertTrue(service.getUpcomingPayRises(6).isEmpty());
    }
}
