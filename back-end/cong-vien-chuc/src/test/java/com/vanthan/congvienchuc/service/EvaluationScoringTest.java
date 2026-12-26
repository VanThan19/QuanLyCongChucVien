package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Thang 100 điểm và tỷ lệ xuất sắc theo NĐ 233/2026 và NĐ 335/2025. */
@ExtendWith(MockitoExtension.class)
class EvaluationScoringTest {

    private static final int UNIT_ID = 5;
    private static final int YEAR = 2026;

    @Mock private StaffEvaluationRepository evaluationRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private UserRepository userRepository;
    @Mock private DisciplineAndRewardRepository disciplineRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private EmployeeAccess employeeAccess;
    private StaffEvaluationServiceImpl evaluationService;
    private HrManagerServiceImpl hrService;

    private final List<StaffEvaluation> rows = new ArrayList<>();
    private final LocalDateTime firstReview = LocalDateTime.of(2026, 12, 1, 8, 0);

    @BeforeEach
    void setUp() {
        EvaluationRules rules = new EvaluationRules(YEAR);
        UnitEvaluationSheetLoader sheetLoader = new UnitEvaluationSheetLoader(
                profileRepository, evaluationRepository, userRepository, employeeAccess, rules);
        evaluationService = new StaffEvaluationServiceImpl(evaluationRepository, profileRepository, unitRepository,
                userRepository, disciplineRepository, employeeAccess, sheetLoader, auditLogService, rules);
        hrService = new HrManagerServiceImpl(profileRepository, unitRepository, userRepository, evaluationRepository,
                null, null, null, null, auditLogService, evaluationService, employeeAccess, sheetLoader, rules);
        List<EmployeeProfile> staff = IntStream.rangeClosed(1, 7).mapToObj(this::employee).toList();
        lenient().when(profileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(UNIT_ID)).thenReturn(staff);
        lenient().when(profileRepository.findById(anyInt())).thenAnswer(call -> staff.stream()
                .filter(e -> e.getEmployeeId().equals(call.getArgument(0))).findFirst());
        lenient().when(evaluationRepository.findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(UNIT_ID, YEAR))
                .thenAnswer(call -> List.copyOf(rows));
        lenient().when(evaluationRepository.findByEmployeeIdInAndEvaluationYear(any(), anyInt()))
                .thenAnswer(call -> List.copyOf(rows));
        lenient().when(evaluationRepository.save(any())).thenAnswer(call -> {
            StaffEvaluation row = call.getArgument(0);
            if (!rows.contains(row)) rows.add(row);
            return row;
        });
        lenient().when(evaluationRepository.saveAll(any())).thenAnswer(call -> {
            Iterable<StaffEvaluation> saved = call.getArgument(0);
            saved.forEach(row -> {
                if (!rows.contains(row)) rows.add(row);
            });
            return List.of();
        });
        lenient().when(employeeAccess.requireUser()).thenReturn(new CustomUserDetails(User.builder()
                .userId(300).username("truongdonvi").fullName("Trưởng đơn vị").unitId(UNIT_ID).active(true)
                .roles(Set.of(Role.builder().roleId(3).roleCode("UNIT_MANAGER").roleName("x").active(true).build()))
                .build()));
    }

    private EmployeeProfile employee(int id) {
        return EmployeeProfile.builder().employeeId(id).employeeCode("CB" + id).unitId(UNIT_ID).birthName("CB " + id).build();
    }

    private Optional<StaffEvaluation> find(int employeeId) {
        return rows.stream().filter(row -> row.getEmployeeId() == employeeId).findFirst();
    }

    private EvaluationStatus statusOf(int employeeId) {
        return find(employeeId).orElseThrow().getStatus();
    }

    private void row(int employeeId, EvaluationClassification classification, EvaluationStatus status) {
        rows.add(StaffEvaluation.builder().employeeId(employeeId).unitId(UNIT_ID).evaluationYear(YEAR)
                .classification(classification).status(status)
                .hrReviewedBy(status == EvaluationStatus.APPROVED ? 200 : null)
                .hrReviewedAt(status == EvaluationStatus.APPROVED ? firstReview : null).build());
    }

    private SaveStaffEvaluationRequest scored(int employeeId, EvaluationClassification classification,
                                             String general, String result) {
        SaveStaffEvaluationRequest item = new SaveStaffEvaluationRequest();
        item.setEmployeeId(employeeId);
        item.setEvaluationYear(YEAR);
        item.setClassification(classification);
        item.setGeneralScore(general == null ? null : new BigDecimal(general));
        item.setResultScore(result == null ? null : new BigDecimal(result));
        return item;
    }

    private void save(SaveStaffEvaluationRequest item) {
        evaluationService.batchSaveEvaluations(BatchSaveEvaluationsRequest.builder()
                .evaluationYear(YEAR).items(List.of(item)).build());
    }

    private String refused(SaveStaffEvaluationRequest item) {
        return assertThrows(BadRequestException.class, () -> save(item)).getMessage();
    }

    @ParameterizedTest(name = "{0} + {1} = {2}")
    @CsvSource({"30, 60, EXCELLENT", "30, 59.5, GOOD", "20, 50, GOOD", "20, 49.5, SATISFACTORY",
            "10, 40, SATISFACTORY", "10, 39.5, UNSATISFACTORY"})
    @DisplayName("Mức xếp loại theo tổng điểm")
    void levelFollowsScore(String general, String result, EvaluationClassification level) {
        save(scored(1, level, general, result));
        assertEquals(level, find(1).orElseThrow().getClassification());
        assertEquals(new BigDecimal(general), find(1).orElseThrow().getGeneralScore());
    }

    @Test
    @DisplayName("Thiếu điểm hoặc mức cao hơn điểm thì không lưu")
    void rejectsMissingOrMismatchedScore() {
        refused(scored(1, EvaluationClassification.GOOD, "25", null));
        refused(scored(1, EvaluationClassification.EXCELLENT, "20", "55"));
        refused(scored(1, EvaluationClassification.SATISFACTORY, "25", "55"));
        assertTrue(rows.isEmpty());
    }

    @Test
    @DisplayName("Đạt từ 90 được xếp Hoàn thành tốt; Không hoàn thành khi đủ điểm phải ghi căn cứ")
    void allowedDowngrades() {
        save(scored(1, EvaluationClassification.GOOD, "28", "65"));
        refused(scored(2, EvaluationClassification.UNSATISFACTORY, "25", "55"));
        SaveStaffEvaluationRequest item = scored(2, EvaluationClassification.UNSATISFACTORY, "25", "55");
        item.setNote("Kết luận của cấp có thẩm quyền");
        save(item);
        assertEquals(EvaluationClassification.UNSATISFACTORY, find(2).orElseThrow().getClassification());
    }

    @Test
    @DisplayName("Trần xuất sắc bằng 20% số người Hoàn thành tốt")
    void excellentCapCountsGoodRatings() {
        for (int id = 1; id <= 5; id++) save(scored(id, EvaluationClassification.GOOD, "25", "55"));
        save(scored(6, EvaluationClassification.EXCELLENT, "28", "65"));
        save(scored(7, EvaluationClassification.EXCELLENT, "28", "65"));
        String message = assertThrows(BadRequestException.class, () -> evaluationService.submitUnitEvaluations(YEAR)).getMessage();
        assertTrue(message.contains("vượt mức trần 1 người"), message);

        save(scored(7, EvaluationClassification.SATISFACTORY, "20", "40"));
        assertEquals(EvaluationStatus.SUBMITTED, evaluationService.submitUnitEvaluations(YEAR).getStatus());
    }

    @Test
    @DisplayName("Bị kỷ luật trong năm thì chỉ được xếp Không hoàn thành nhiệm vụ")
    void disciplineForcesUnsatisfactory() {
        DisciplineAndReward discipline = DisciplineAndReward.builder().category("Khiển trách").decisionNumber("12/QĐ")
                .decisionDate(LocalDate.of(YEAR, 3, 1)).effectiveDate(LocalDate.of(YEAR, 3, 1)).build();
        lenient().when(disciplineRepository.findDisciplinesAffectingYear(eq(1), any(), any(), any()))
                .thenReturn(List.of(discipline));
        refused(scored(1, EvaluationClassification.SATISFACTORY, "20", "40"));
        save(scored(1, EvaluationClassification.UNSATISFACTORY, "25", "55"));
        assertEquals(EvaluationClassification.UNSATISFACTORY, find(1).orElseThrow().getClassification());
    }

    @Test
    @DisplayName("Dòng đã xếp loại mà chưa chấm điểm thì chưa gửi được")
    void unscoredRowBlocksSubmit() {
        for (int id = 1; id <= 7; id++) row(id, EvaluationClassification.GOOD, EvaluationStatus.DRAFT);
        String message = assertThrows(BadRequestException.class, () -> evaluationService.submitUnitEvaluations(YEAR)).getMessage();
        assertTrue(message.contains("Chưa chấm điểm"), message);
    }
}
