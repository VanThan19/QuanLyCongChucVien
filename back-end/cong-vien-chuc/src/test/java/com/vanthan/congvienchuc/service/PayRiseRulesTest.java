package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.lenient;

import com.vanthan.congvienchuc.dto.response.PayRiseWarningDTO;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.SalaryHistory;
import com.vanthan.congvienchuc.entity.StaffCategory;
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
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Kéo dài nâng lương do kỷ luật (Thông tư 03/2021/TT-BNV) và hệ số lương cán sự (Bảng 2 Nghị định 204/2004/NĐ-CP). */
@ExtendWith(MockitoExtension.class)
class PayRiseRulesTest {

    @Mock private SalaryHistoryRepository salaryRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private DisciplineAndRewardRepository disciplineRepository;
    @Mock private com.vanthan.congvienchuc.repository.StaffEvaluationRepository evaluationRepository;
    @Mock private EmployeeAccess employeeAccess;
    @InjectMocks private SalaryHistoryServiceImpl service;

    private final LocalDate gradeStart = LocalDate.now().withDayOfMonth(1).minusYears(2);

    private EmployeeProfile emp;

    private void employee(String rankCode, String rank, String grade, String coefficient) {
        emp = EmployeeProfile.builder().employeeId(1).employeeCode("CB1").birthName("A").unitId(1)
                .civilServiceRank(rank).rankCode(rankCode).recruitmentDate(gradeStart).staffCategory(StaffCategory.VIEN_CHUC).build();
        lenient().when(profileRepository.findAll()).thenReturn(List.of(emp));
        lenient().when(profileRepository.findById(1)).thenReturn(Optional.of(emp));
        if (grade != null) {
            SalaryHistory row = SalaryHistory.builder().salaryHistoryId(1).employeeId(1).monthYear(gradeStart)
                    .rankCode(rankCode).grade(grade).coefficient(new BigDecimal(coefficient)).build();
            lenient().when(salaryRepository.findByEmployeeIdOrderByMonthYearDesc(1)).thenReturn(List.of(row));
        }
    }

    private DisciplineAndReward decision(String type, String category, LocalDate from) {
        return DisciplineAndReward.builder().employeeId(1).recordType(type).category(category).decisionNumber("9/QĐ")
                .effectiveDate(from).expirationDate(from.plusMonths(12)).build();
    }

    private void decisions(DisciplineAndReward... records) {
        lenient().when(disciplineRepository.findByEmployeeIdOrderByEffectiveDateDesc(1)).thenReturn(Stream.of(records).toList());
    }

    private PayRiseWarningDTO warning() {
        List<PayRiseWarningDTO> warnings = service.getUpcomingPayRises(60);
        assertEquals(1, warnings.size());
        return warnings.get(0);
    }

    private StaffEvaluation rated(int year, EvaluationClassification classification, EvaluationStatus status) {
        return StaffEvaluation.builder().employeeId(1).unitId(1).evaluationYear(year)
                .classification(classification).status(status).build();
    }

    private void ratings(StaffEvaluation... rows) {
        lenient().when(evaluationRepository.findByEmployeeIdOrderByEvaluationYearDesc(1)).thenReturn(List.of(rows));
    }

    @Test
    @DisplayName("Mỗi năm được duyệt Không hoàn thành trong thời gian giữ bậc kéo dài thêm 6 tháng")
    void postponedByUnsatisfactoryYears() {
        employee("V.07.01.03", "Giảng viên", "Bậc 3", "3.00");
        decisions();
        int year = gradeStart.getYear();
        ratings(rated(year + 1, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.APPROVED),
                rated(year, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.APPROVED),
                rated(year - 1, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.APPROVED),
                rated(year + 2, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.SUBMITTED));

        PayRiseWarningDTO dto = warning();
        assertEquals(12, dto.getPostponedMonths(), "Không tính năm trước khi giữ bậc và kết quả chưa duyệt");
        assertEquals(gradeStart.plusYears(3).plusMonths(12), dto.getNextPayRiseDate());
        assertFalse(dto.isHasActiveDiscipline());
        assertEquals("Kéo dài 12 tháng do không hoàn thành nhiệm vụ năm " + year + ", " + (year + 1), dto.getDisciplineNote());
    }

    @Test
    @DisplayName("Cùng năm có kỷ luật thì chỉ tính theo kỷ luật, khác năm thì cộng dồn")
    void unsatisfactoryAndDiscipline() {
        employee("V.07.01.03", "Giảng viên", "Bậc 3", "3.00");
        LocalDate decided = gradeStart.plusMonths(1);
        decisions(decision("DISCIPLINE", "Cảnh cáo", decided));
        ratings(rated(decided.getYear(), EvaluationClassification.UNSATISFACTORY, EvaluationStatus.APPROVED));
        assertEquals(6, warning().getPostponedMonths());

        ratings(rated(decided.getYear() + 1, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.APPROVED));
        assertEquals(12, warning().getPostponedMonths());
    }

    @ParameterizedTest(name = "{0}: kéo dài {1} tháng")
    @CsvSource({"Khiển trách, 3", "Cảnh cáo, 6", "Giáng chức, 12", "Cách chức, 12"})
    @DisplayName("Mức kéo dài 3, 6, 12 tháng theo hình thức kỷ luật, tính cả khi quyết định đã hết hạn")
    void postponedByForm(String category, int months) {
        employee("V.07.01.03", "Giảng viên", "Bậc 3", "3.00");
        decisions(decision("DISCIPLINE", category, gradeStart.plusMonths(1)), decision("REWARD", "Giấy khen", gradeStart.plusMonths(2)));

        PayRiseWarningDTO dto = warning();
        LocalDate expected = gradeStart.plusYears(3).plusMonths(months);
        assertEquals(months, dto.getPostponedMonths());
        assertEquals(expected, dto.getNextPayRiseDate());
        assertTrue(dto.isHasActiveDiscipline());
        assertEquals("Kéo dài " + months + " tháng do kỷ luật " + category + " (QĐ số 9/QĐ)", dto.getDisciplineNote());
        assertEquals(expected, service.getSalaryHistoriesByEmployeeId(1).get(0).getNextPayRiseDate(), "Cán bộ thấy cùng ngày");
    }

    @ParameterizedTest(name = "Công chức, {0}: kéo dài {1} tháng")
    @CsvSource({"Khiển trách, 6", "Cảnh cáo, 6", "Cách chức, 12"})
    @DisplayName("Công chức bị khiển trách kéo dài 6 tháng, không phải 3 tháng như viên chức")
    void postponedForCivilServant(String category, int months) {
        employee("01.003", "Chuyên viên", "Bậc 3", "3.00");
        emp.setStaffCategory(StaffCategory.CONG_CHUC);
        decisions(decision("DISCIPLINE", category, gradeStart.plusMonths(1)));

        PayRiseWarningDTO dto = warning();
        assertEquals(months, dto.getPostponedMonths());
        assertEquals(StaffCategory.CONG_CHUC, dto.getStaffCategory());
        assertEquals(gradeStart.plusYears(3).plusMonths(months), dto.getNextPayRiseDate());
        assertEquals(dto.getNextPayRiseDate(), service.getSalaryHistoriesByEmployeeId(1).get(0).getNextPayRiseDate());
        assertFalse(dto.getDisciplineNote().contains("chưa ghi"));
    }

    @Test
    @DisplayName("Hồ sơ chưa phân loại tạm tính mức viên chức và nói rõ điều đó khi bị khiển trách")
    void unclassifiedIsFlagged() {
        employee("01.003", "Chuyên viên", "Bậc 3", "3.00");
        emp.setStaffCategory(null);
        decisions(decision("DISCIPLINE", "Khiển trách", gradeStart.plusMonths(1)));
        assertEquals(3, warning().getPostponedMonths());
        assertTrue(warning().getDisciplineNote().endsWith("Hồ sơ chưa ghi là công chức hay viên chức, đang tính theo mức viên chức"));

        decisions(decision("DISCIPLINE", "Cảnh cáo", gradeStart.plusMonths(1)));
        assertFalse(warning().getDisciplineNote().contains("chưa ghi"));
    }

    @Test
    @DisplayName("Hồ sơ chưa có mã ngạch thì để trống, không gán mã giảng viên")
    void missingRankCodeStaysEmpty() {
        employee(null, null, null, null);
        assertNull(warning().getRankCode());
        assertEquals("Chưa xếp ngạch", warning().getRankName());
    }

    @Test
    @DisplayName("Nhiều quyết định trong cùng bậc thì cộng dồn, kỷ luật từ bậc trước không tính lại")
    void sumsWithinGradeOnly() {
        employee("V.07.01.03", "Giảng viên", "Bậc 3", "3.00");
        decisions(decision("DISCIPLINE", "Cảnh cáo", gradeStart.plusMonths(14)), decision("DISCIPLINE", "Khiển trách", gradeStart));
        assertEquals(9, warning().getPostponedMonths());

        decisions(decision("DISCIPLINE", "Cảnh cáo", gradeStart.minusDays(1)));
        assertNull(warning().getPostponedMonths());
        assertFalse(warning().isHasActiveDiscipline());
        assertEquals(gradeStart.plusYears(3), warning().getNextPayRiseDate());
    }

    @Test
    @DisplayName("Người bị buộc thôi việc không còn trong danh sách nâng lương")
    void dismissedIsExcluded() {
        employee("V.07.01.03", "Giảng viên", "Bậc 3", "3.00");
        decisions(decision("DISCIPLINE", "Buộc thôi việc", gradeStart.plusMonths(5)));
        assertTrue(service.getUpcomingPayRises(60).isEmpty());
        assertNull(service.getSalaryHistoriesByEmployeeId(1).get(0).getNextPayRiseDate());
    }

    @ParameterizedTest(name = "{0} {1} {2}: {4} năm, lên {5}")
    @CsvSource(nullValues = "-", value = {
        "01.004, Cán sự, -, -, 3, 2.41, 10",
        "01.004, Cán sự, Bậc 1, 2.10, 3, 2.41, 10",
        "01.004, Cán sự, Bậc 9, 4.58, 3, 4.89, 10",
        "-, Cán sự hành chính, -, -, 3, 2.41, 10",
        "01.004, Cán sự, Bậc 2, 2.06, 2, 2.26, 12",
        "01.005, Nhân viên, Bậc 1, 1.86, 2, 2.06, 12",
        "-, Kỹ thuật viên trung cấp, -, -, 2, 2.06, 12",
        "01.003, Chuyên viên, Bậc 1, 2.34, 3, 2.67, 9"
    })
    @DisplayName("Cán sự hưởng 2,10 đến 4,89, 3 năm một bậc; người còn ở bảng loại B nâng tiếp theo loại B")
    void officerScale(String code, String rank, String grade, String coefficient, int years, BigDecimal next, int maxGrade) {
        employee(code, rank, grade, coefficient);
        PayRiseWarningDTO dto = warning();
        assertEquals(years, dto.getCycleYears());
        assertEquals(next, dto.getSuggestedNextCoeff());
        assertEquals(maxGrade, dto.getMaxGrade());
    }

    @Test
    @DisplayName("Cán sự bậc 10 là kịch khung")
    void officerTopGrade() {
        employee("01.004", "Cán sự", "Bậc 10", "4.89");
        assertTrue(warning().isAtMaxGrade());
        assertEquals(new BigDecimal("4.89"), warning().getSuggestedNextCoeff());
    }
}
