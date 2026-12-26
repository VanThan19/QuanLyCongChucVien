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

import com.vanthan.congvienchuc.dto.request.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Trưởng đơn vị chỉ lập và gửi bảng đánh giá, chỉ Phòng TCCB mới duyệt được. */
@ExtendWith(MockitoExtension.class)
class EvaluationApprovalFlowTest {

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
        // Các tình huống ở đây theo quy định NĐ 90; thang 100 điểm kiểm ở EvaluationScoringTest
        EvaluationRules rules = new EvaluationRules(2100);
        UnitEvaluationSheetLoader sheetLoader = new UnitEvaluationSheetLoader(
                profileRepository, evaluationRepository, userRepository, employeeAccess, rules);
        evaluationService = new StaffEvaluationServiceImpl(evaluationRepository, profileRepository, unitRepository,
                userRepository, disciplineRepository, employeeAccess, sheetLoader, auditLogService, rules);
        hrService = new HrManagerServiceImpl(profileRepository, unitRepository, userRepository, evaluationRepository,
                null, null, null, null, auditLogService, evaluationService, employeeAccess, sheetLoader, rules);
        List<EmployeeProfile> staff = List.of(employee(1), employee(2));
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

    private SaveStaffEvaluationRequest rate(int employeeId) {
        SaveStaffEvaluationRequest item = new SaveStaffEvaluationRequest();
        item.setEmployeeId(employeeId);
        item.setEvaluationYear(YEAR);
        item.setClassification(EvaluationClassification.GOOD);
        return item;
    }

    private void saveBatch(EvaluationStatus status) {
        evaluationService.batchSaveEvaluations(BatchSaveEvaluationsRequest.builder()
                .evaluationYear(YEAR).status(status).items(List.of(rate(1), rate(2))).build());
    }

    /** Kỳ đã duyệt cho cán bộ 1, cán bộ 2 được đánh giá bổ sung. */
    private void approvedYearWithSupplement() {
        row(1, EvaluationClassification.GOOD, EvaluationStatus.APPROVED);
        saveBatch(EvaluationStatus.APPROVED);
    }

    @ParameterizedTest
    @EnumSource(EvaluationStatus.class)
    @DisplayName("Lưu bảng luôn là dự thảo dù client gửi trạng thái nào")
    void batchSave_ignoresClientStatus(EvaluationStatus clientStatus) {
        saveBatch(clientStatus);
        assertEquals(EvaluationStatus.DRAFT, statusOf(1));
        assertEquals(EvaluationStatus.DRAFT, statusOf(2));
    }

    @Test
    @DisplayName("Luồng chính: lưu, gửi, Phòng TCCB duyệt")
    void normalFlow() {
        saveBatch(EvaluationStatus.DRAFT);
        assertEquals(EvaluationStatus.SUBMITTED, evaluationService.submitUnitEvaluations(YEAR).getStatus());
        approveAsHr();
        assertEquals(EvaluationStatus.APPROVED, evaluationService.getEvaluationSummary(YEAR).getStatus());
        String entityId = UNIT_ID + "-" + YEAR;
        verify(auditLogService).logByCurrentUser(eq("SUBMIT_EVALUATION"), eq("UnitEvaluation"), eq(entityId), isNull(), any());
        verify(auditLogService).logByCurrentUser(eq("APPROVE_EVALUATION"), eq("UnitEvaluation"), eq(entityId), isNull(), any());
    }

    @Test
    @DisplayName("Trả bảng về và rút bảng đều ghi nhật ký, thao tác bị từ chối thì không ghi")
    void rejectAndWithdraw_areLogged() {
        saveBatch(EvaluationStatus.DRAFT);
        assertThrows(BadRequestException.class, () -> hrService.approveUnitEvaluation(UNIT_ID, YEAR));
        verifyNoInteractions(auditLogService);

        evaluationService.submitUnitEvaluations(YEAR);
        evaluationService.withdrawUnitEvaluations(YEAR);
        evaluationService.submitUnitEvaluations(YEAR);
        hrService.rejectUnitEvaluation(UNIT_ID, YEAR, "Thiếu minh chứng");
        verify(auditLogService).logByCurrentUser(eq("WITHDRAW_EVALUATION"), any(), any(), isNull(), any());
        verify(auditLogService).logByCurrentUser(eq("REJECT_EVALUATION"), any(), any(), isNull(), contains("Thiếu minh chứng"));
    }

    @Test
    @DisplayName("Còn người chưa xếp loại thì không gửi được, bảng đã lỡ gửi thì không duyệt được")
    void unratedStaff_blocksSubmitAndApprove() {
        evaluationService.saveSingleEvaluation(rate(1));
        BadRequestException refusal = assertThrows(BadRequestException.class, () -> evaluationService.submitUnitEvaluations(YEAR));
        assertTrue(refusal.getMessage().contains("CB 2"));
        assertEquals(EvaluationStatus.DRAFT, statusOf(1));

        rows.clear();
        row(1, EvaluationClassification.GOOD, EvaluationStatus.SUBMITTED);
        row(2, EvaluationClassification.UNRATED, EvaluationStatus.SUBMITTED);
        assertThrows(BadRequestException.class, () -> hrService.approveUnitEvaluation(UNIT_ID, YEAR));
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(2));

        when(unitRepository.findAll()).thenReturn(List.of(Unit.builder().unitId(UNIT_ID).unitName("Khoa A").build()));
        String message = hrService.approveAllUnitsEvaluation(YEAR);
        assertTrue(message.contains("Đã thẩm định 0 đơn vị") && message.contains("Khoa A"));
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(1));
    }

    @Test
    @DisplayName("Kỷ luật có sau khi chấm vẫn chặn lúc gửi và lúc duyệt")
    void disciplineAfterRating_blocksSubmitAndApprove() {
        saveBatch(EvaluationStatus.DRAFT);
        DisciplineAndReward discipline = DisciplineAndReward.builder().category("Khiển trách").decisionNumber("12/QĐ")
                .decisionDate(LocalDate.of(YEAR, 3, 1)).effectiveDate(LocalDate.of(YEAR, 3, 1)).build();
        LocalDate from = LocalDate.of(YEAR, 1, 1);
        LocalDate to = LocalDate.of(YEAR, 12, 31);
        lenient().when(disciplineRepository.findDisciplinesAffectingYear(eq(2), eq(from), eq(to), any())).thenReturn(List.of(discipline));
        assertThrows(BadRequestException.class, () -> evaluationService.submitUnitEvaluations(YEAR));

        rows.forEach(row -> row.setStatus(EvaluationStatus.SUBMITTED));
        assertThrows(BadRequestException.class, () -> hrService.approveUnitEvaluation(UNIT_ID, YEAR));

        find(2).orElseThrow().setClassification(EvaluationClassification.SATISFACTORY);
        approveAsHr();
        assertEquals(EvaluationStatus.APPROVED, statusOf(2));
    }

    @Test
    @DisplayName("Kỷ luật năm trước chỉ chặn khi còn trong 12 tháng, dù để trống hay ghi ngày hết hạn 24 tháng")
    void oldDiscipline_blocksOnlyWithinTwelveMonths() {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusMonths(13);
        int year = start.getYear() + 1;
        DisciplineAndReward old = DisciplineAndReward.builder().category("Cách chức").decisionNumber("5/QĐ")
                .decisionDate(start).effectiveDate(start).build();
        lenient().when(disciplineRepository.findDisciplinesAffectingYear(eq(1), any(), any(), any())).thenReturn(List.of(old));
        SaveStaffEvaluationRequest request = rate(1);
        request.setEvaluationYear(year);

        evaluationService.saveSingleEvaluation(request);
        old.setExpirationDate(start.plusMonths(24));
        evaluationService.saveSingleEvaluation(request);

        // Lùi ngày để quyết định của năm trước vẫn còn hiệu lực hôm nay
        LocalDate recent = today.minusMonths(11);
        request.setEvaluationYear(recent.getYear() + 1);
        old.setDecisionDate(recent);
        old.setEffectiveDate(recent);
        String message = assertThrows(BadRequestException.class, () -> evaluationService.saveSingleEvaluation(request)).getMessage();
        assertTrue(message.contains("5/QĐ"), message);
    }

    @Test
    @DisplayName("Đánh giá bổ sung sau khi kỳ đã duyệt phải chờ duyệt, dòng cũ giữ nguyên")
    void supplement_waitsForHr() {
        approvedYearWithSupplement();
        assertEquals(EvaluationStatus.APPROVED, statusOf(1));
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(2));
        assertEquals(EvaluationStatus.SUBMITTED, evaluationService.getEvaluationSummary(YEAR).getStatus());
    }

    @Test
    @DisplayName("Lưu đơn lẻ sau khi kỳ đã duyệt cũng phải chờ duyệt")
    void supplement_single() {
        row(1, EvaluationClassification.GOOD, EvaluationStatus.APPROVED);
        evaluationService.saveSingleEvaluation(rate(2));
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(2));
        SaveStaffEvaluationRequest approvedRow = rate(1);
        assertThrows(BadRequestException.class, () -> evaluationService.saveSingleEvaluation(approvedRow));
    }

    @Test
    @DisplayName("Phòng TCCB duyệt bổ sung không đổi người duyệt và ngày duyệt của dòng cũ")
    void supplement_approvedByHr() {
        approvedYearWithSupplement();
        approveAsHr();
        assertEquals(EvaluationStatus.APPROVED, statusOf(2));
        assertEquals(firstReview, find(1).orElseThrow().getHrReviewedAt());
        assertEquals(200, find(1).orElseThrow().getHrReviewedBy());
    }

    @Test
    @DisplayName("Phòng TCCB trả về bổ sung chỉ ảnh hưởng dòng bổ sung, sau đó gửi lại được")
    void supplement_rejectedThenResent() {
        approvedYearWithSupplement();
        hrService.rejectUnitEvaluation(UNIT_ID, YEAR, "Thiếu minh chứng");
        assertEquals(EvaluationStatus.APPROVED, statusOf(1));
        assertEquals(EvaluationStatus.REJECTED, statusOf(2));

        saveBatch(EvaluationStatus.DRAFT);
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(2));
    }

    @Test
    @DisplayName("Rút lại bổ sung không kéo dòng đã duyệt về dự thảo")
    void supplement_withdraw() {
        approvedYearWithSupplement();
        evaluationService.withdrawUnitEvaluations(YEAR);
        assertEquals(EvaluationStatus.APPROVED, statusOf(1));
        assertEquals(EvaluationStatus.DRAFT, statusOf(2));
    }

    @Test
    @DisplayName("Thẩm định xong phải chờ Ban Giám hiệu: đơn vị không sửa được, chưa tính là đã duyệt")
    void reviewedWaitsForBoard() {
        saveBatch(EvaluationStatus.DRAFT);
        evaluationService.submitUnitEvaluations(YEAR);
        loginAs(200, null, "HR_MANAGER");
        assertThrows(BadRequestException.class, () -> hrService.finalApproveUnit(UNIT_ID, YEAR));
        hrService.approveUnitEvaluation(UNIT_ID, YEAR);
        assertEquals(EvaluationStatus.REVIEWED, statusOf(1));

        loginAs(300, UNIT_ID, "UNIT_MANAGER");
        assertThrows(BadRequestException.class, () -> evaluationService.saveSingleEvaluation(rate(1)));
        assertThrows(BadRequestException.class, () -> evaluationService.submitUnitEvaluations(YEAR));
        assertThrows(BadRequestException.class, () -> evaluationService.withdrawUnitEvaluations(YEAR));

        loginAs(400, null, "BOARD");
        hrService.finalRejectUnit(UNIT_ID, YEAR, "Xem lại");
        assertEquals(EvaluationStatus.REJECTED, statusOf(1));
    }

    /** Trưởng phòng TCCB thẩm định, Ban Giám hiệu duyệt, sau đó trưởng đơn vị đăng nhập lại. */
    private void approveAsHr() {
        loginAs(200, null, "HR_MANAGER");
        hrService.approveUnitEvaluation(UNIT_ID, YEAR);
        hrService.finalApproveUnit(UNIT_ID, YEAR);
        loginAs(300, UNIT_ID, "UNIT_MANAGER");
    }

    private void loginAs(int userId, Integer unitId, String... roleCodes) {
        Set<Role> roles = new HashSet<>();
        for (String code : roleCodes) {
            roles.add(Role.builder().roleId(code.hashCode()).roleCode(code).roleName(code).active(true).build());
        }
        lenient().when(employeeAccess.requireUser()).thenReturn(new CustomUserDetails(User.builder()
                .userId(userId).username("u" + userId).fullName("U" + userId).unitId(unitId).active(true).roles(roles).build()));
    }

    @Test
    @DisplayName("Trưởng phòng TCCB không lập bảng xếp loại thay đơn vị, kể cả khi tài khoản không có đơn vị")
    void hrManager_cannotRateAsUnit() {
        for (Integer unitId : new Integer[] {null, UNIT_ID}) {
            loginAs(200, unitId, "HR_MANAGER");
            SaveStaffEvaluationRequest item = rate(1);
            assertThrows(ForbiddenException.class, () -> evaluationService.saveSingleEvaluation(item));
            assertThrows(ForbiddenException.class, () -> evaluationService.submitUnitEvaluations(YEAR));
            assertThrows(ForbiddenException.class, () -> evaluationService.getUnitEvaluations(YEAR));
        }
        assertTrue(rows.isEmpty());
    }

    @Test
    @DisplayName("Người kiêm hai vai trò không tự duyệt bảng do mình lập, người khác thì duyệt được")
    void dualRole_cannotApproveOwnSheet() {
        loginAs(300, UNIT_ID, "UNIT_MANAGER", "HR_MANAGER");
        saveBatch(EvaluationStatus.DRAFT);
        evaluationService.submitUnitEvaluations(YEAR);
        String message = assertThrows(BadRequestException.class, () -> hrService.approveUnitEvaluation(UNIT_ID, YEAR)).getMessage();
        assertTrue(message.contains("không được tự duyệt"), message);
        assertEquals(EvaluationStatus.SUBMITTED, statusOf(1));

        approveAsHr();
        assertEquals(EvaluationStatus.APPROVED, statusOf(1));
    }
}
