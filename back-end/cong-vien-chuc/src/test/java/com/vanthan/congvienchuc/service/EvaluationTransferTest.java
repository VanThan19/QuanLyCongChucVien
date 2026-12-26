package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.lenient;

import com.vanthan.congvienchuc.dto.request.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.response.StaffEvaluationDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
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
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Đánh giá người chuyển đơn vị giữa năm và xếp loại trưởng đơn vị. */
@ExtendWith(MockitoExtension.class)
class EvaluationTransferTest {

    private static final int YEAR = 2026;
    private static final int OLD_UNIT = 1;
    private static final int NEW_UNIT = 2;
    private static final int LEADER = 20;
    private static final int LEADER_USER = 300;
    private static final int HR_USER = 900;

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
    private final List<EmployeeProfile> staff = new ArrayList<>();
    private final CustomUserDetails unitManager = user(LEADER_USER, "UNIT_MANAGER", NEW_UNIT);
    private final CustomUserDetails hrManager = user(HR_USER, "HR_MANAGER", null);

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

        // Đơn vị mới: trưởng đơn vị 20 và cán bộ 21..29, cán bộ 7 chuyển từ đơn vị cũ sang
        staff.add(employee(7, NEW_UNIT));
        for (int id = LEADER; id < LEADER + 10; id++) staff.add(employee(id, NEW_UNIT));

        lenient().when(profileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(anyInt()))
                .thenAnswer(call -> staff.stream().filter(e -> e.getUnitId().equals(call.getArgument(0))).toList());
        lenient().when(profileRepository.findActiveById(anyInt()))
                .thenAnswer(call -> staff.stream().filter(e -> e.getEmployeeId().equals(call.getArgument(0))).findFirst());
        lenient().when(profileRepository.findAllById(any())).thenAnswer(call -> {
            Iterable<Integer> ids = call.getArgument(0);
            List<Integer> wanted = StreamSupport.stream(ids.spliterator(), false).toList();
            return staff.stream().filter(e -> wanted.contains(e.getEmployeeId())).toList();
        });
        lenient().when(evaluationRepository.findByEmployeeIdInAndEvaluationYear(any(), anyInt())).thenAnswer(call -> {
            Collection<Integer> ids = call.getArgument(0);
            return rows.stream().filter(r -> ids.contains(r.getEmployeeId())).toList();
        });
        lenient().when(evaluationRepository.findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(anyInt(), anyInt()))
                .thenAnswer(call -> rows.stream().filter(r -> r.getUnitId().equals(call.getArgument(0))).toList());
        lenient().when(evaluationRepository.findByEmployeeIdOrderByEvaluationYearDesc(anyInt()))
                .thenAnswer(call -> rows.stream().filter(r -> r.getEmployeeId().equals(call.getArgument(0))).toList());
        lenient().when(evaluationRepository.save(any())).thenAnswer(call -> store(call.getArgument(0)));
        lenient().when(evaluationRepository.saveAll(any())).thenAnswer(call -> {
            Iterable<StaffEvaluation> saved = call.getArgument(0);
            saved.forEach(this::store);
            return List.of();
        });
        lenient().when(userRepository.findActiveUnitManagers(NEW_UNIT)).thenReturn(List.of(unitManager.getUser()));
        lenient().when(employeeAccess.employeeIdOf(any(User.class))).thenReturn(LEADER);
        lenient().when(employeeAccess.employeeIdOf(any(CustomUserDetails.class))).thenReturn(null);
        lenient().when(employeeAccess.employeeIdOf(unitManager)).thenReturn(LEADER);
        lenient().when(employeeAccess.canView(anyInt())).thenReturn(true);
        loginAs(unitManager);
    }

    /** Giữ đúng ràng buộc của bảng StaffEvaluations: mỗi cán bộ một dòng mỗi năm. */
    private StaffEvaluation store(StaffEvaluation row) {
        boolean duplicated = rows.stream().anyMatch(r -> r != row && Objects.equals(r.getEmployeeId(), row.getEmployeeId()));
        if (duplicated) throw new IllegalStateException("Trùng (EmployeeId, EvaluationYear): " + row.getEmployeeId());
        if (!rows.contains(row)) rows.add(row);
        return row;
    }

    private static CustomUserDetails user(int id, String role, Integer unitId) {
        return new CustomUserDetails(User.builder().userId(id).username("u" + id).fullName("U" + id).unitId(unitId)
                .active(true).roles(Set.of(Role.builder().roleId(1).roleCode(role).roleName(role).active(true).build()))
                .build());
    }

    private void loginAs(CustomUserDetails user) {
        lenient().when(employeeAccess.requireUser()).thenReturn(user);
    }

    private static EmployeeProfile employee(int id, int unitId) {
        return EmployeeProfile.builder().employeeId(id).employeeCode("CB" + id).unitId(unitId).birthName("CB " + id).build();
    }

    private StaffEvaluation row(int employeeId, int unitId, EvaluationClassification classification, EvaluationStatus status) {
        StaffEvaluation row = StaffEvaluation.builder().employeeId(employeeId).unitId(unitId).evaluationYear(YEAR)
                .classification(classification).status(status).evaluatedBy(301).build();
        rows.add(row);
        return row;
    }

    private Optional<StaffEvaluation> find(int employeeId) {
        return rows.stream().filter(r -> r.getEmployeeId() == employeeId).findFirst();
    }

    private StaffEvaluationDTO shown(int unitId, int employeeId) {
        return evaluationService.getUnitEvaluationsByUnit(unitId, YEAR).stream()
                .filter(item -> item.getEmployeeId() == employeeId).findFirst().orElseThrow();
    }

    private SaveStaffEvaluationRequest rate(int employeeId, EvaluationClassification classification) {
        SaveStaffEvaluationRequest item = new SaveStaffEvaluationRequest();
        item.setEmployeeId(employeeId);
        item.setEvaluationYear(YEAR);
        item.setClassification(classification);
        return item;
    }

    private void saveAll(EvaluationClassification classification) {
        evaluationService.batchSaveEvaluations(BatchSaveEvaluationsRequest.builder().evaluationYear(YEAR)
                .items(staff.stream().map(e -> rate(e.getEmployeeId(), classification)).toList()).build());
    }

    @Test
    @DisplayName("Kết quả đã duyệt ở đơn vị cũ: đơn vị mới chỉ xem, không ghi đè, vẫn gửi duyệt được")
    void approvedElsewhere_isKept() {
        StaffEvaluation old = row(7, OLD_UNIT, EvaluationClassification.EXCELLENT, EvaluationStatus.APPROVED);

        assertEquals(EvaluationStatus.DRAFT, evaluationService.getEvaluationSummary(YEAR).getStatus());
        StaffEvaluationDTO item = shown(NEW_UNIT, 7);
        assertTrue(item.isRatedByOtherUnit());
        assertEquals(EvaluationClassification.EXCELLENT, item.getClassification());

        saveAll(EvaluationClassification.SATISFACTORY);
        assertEquals(EvaluationStatus.SUBMITTED, evaluationService.submitUnitEvaluations(YEAR).getStatus());
        loginAs(hrManager);
        hrService.approveUnitEvaluation(NEW_UNIT, YEAR);
        hrService.finalApproveUnit(NEW_UNIT, YEAR);

        assertEquals(EvaluationClassification.EXCELLENT, old.getClassification());
        assertEquals(EvaluationStatus.APPROVED, old.getStatus());
        assertEquals(OLD_UNIT, old.getUnitId());
        assertEquals(11, rows.size());
    }

    @Test
    @DisplayName("Kết quả duyệt ở đơn vị cũ không tính vào trần 20% của đơn vị mới mà vẫn tính ở đơn vị cũ")
    void approvedElsewhere_quota() {
        staff.add(employee(1, OLD_UNIT));
        row(7, OLD_UNIT, EvaluationClassification.EXCELLENT, EvaluationStatus.APPROVED);

        var newUnit = evaluationService.getEvaluationSummaryByUnit(NEW_UNIT, YEAR);
        assertEquals(10, newUnit.getTotalStaff());
        assertEquals(0, newUnit.getExcellentCount());
        var oldUnit = evaluationService.getEvaluationSummaryByUnit(OLD_UNIT, YEAR);
        assertEquals(2, oldUnit.getTotalStaff());
        assertEquals(1, oldUnit.getExcellentCount());
        assertTrue(shown(OLD_UNIT, 7).isTransferredOut());
    }

    @Test
    @DisplayName("Chưa duyệt ở đơn vị cũ thì đơn vị mới đánh giá tiếp trên cùng một dòng")
    void pendingElsewhere_isTakenOver() {
        StaffEvaluation old = row(7, OLD_UNIT, EvaluationClassification.GOOD, EvaluationStatus.SUBMITTED);
        old.setHrNote("Ghi chú cho đơn vị cũ");

        assertEquals(EvaluationStatus.DRAFT, evaluationService.getEvaluationSummary(YEAR).getStatus());
        assertEquals(EvaluationStatus.DRAFT, shown(NEW_UNIT, 7).getStatus());
        assertEquals(0, evaluationService.getEvaluationSummaryByUnit(OLD_UNIT, YEAR).getTotalStaff());

        saveAll(EvaluationClassification.GOOD);
        evaluationService.submitUnitEvaluations(YEAR);
        assertEquals(NEW_UNIT, old.getUnitId());
        assertEquals(EvaluationStatus.SUBMITTED, old.getStatus());
        assertNull(old.getHrNote());
        assertEquals(1, rows.stream().filter(r -> r.getEmployeeId() == 7).count());
    }

    @Test
    @DisplayName("Đơn vị mới đã được duyệt cả bảng thì người chuyển đến được đánh giá bổ sung")
    void arrivesAfterApproval() {
        for (int id = LEADER; id < LEADER + 10; id++) row(id, NEW_UNIT, EvaluationClassification.GOOD, EvaluationStatus.APPROVED);
        row(7, OLD_UNIT, EvaluationClassification.GOOD, EvaluationStatus.DRAFT);

        evaluationService.saveSingleEvaluation(rate(7, EvaluationClassification.SATISFACTORY));
        assertEquals(EvaluationStatus.SUBMITTED, find(7).orElseThrow().getStatus());
        assertEquals(NEW_UNIT, find(7).orElseThrow().getUnitId());
        assertEquals(EvaluationStatus.APPROVED, find(21).orElseThrow().getStatus());
    }

    @Test
    @DisplayName("Trưởng đơn vị không tự xếp loại cho mình được")
    void leader_cannotRateSelf() {
        saveAll(EvaluationClassification.GOOD);
        assertTrue(find(LEADER).isEmpty());
        assertTrue(find(21).isPresent());
        SaveStaffEvaluationRequest own = rate(LEADER, EvaluationClassification.GOOD);
        assertThrows(ForbiddenException.class, () -> evaluationService.saveSingleEvaluation(own));
    }

    @Test
    @DisplayName("Kết quả trưởng đơn vị tự nhập từ trước bị bỏ khi gửi duyệt")
    void leader_oldSelfRatingIsDropped() {
        StaffEvaluation own = row(LEADER, NEW_UNIT, EvaluationClassification.EXCELLENT, EvaluationStatus.DRAFT);
        own.setEvaluatedBy(LEADER_USER);
        assertEquals(EvaluationClassification.UNRATED, shown(NEW_UNIT, LEADER).getClassification());
        saveAll(EvaluationClassification.GOOD);
        evaluationService.submitUnitEvaluations(YEAR);
        assertEquals(EvaluationClassification.UNRATED, own.getClassification());
    }

    @Test
    @DisplayName("Phòng TCCB xếp loại trưởng đơn vị rồi duyệt chung cả bảng")
    void leader_ratedByHr() {
        SaveStaffEvaluationRequest leader = rate(LEADER, EvaluationClassification.EXCELLENT);
        loginAs(hrManager);
        assertThrows(BadRequestException.class, () -> evaluationService.rateUnitLeader(leader));

        loginAs(unitManager);
        saveAll(EvaluationClassification.GOOD);
        evaluationService.submitUnitEvaluations(YEAR);

        loginAs(hrManager);
        evaluationService.rateUnitLeader(leader);
        assertEquals(EvaluationStatus.SUBMITTED, find(LEADER).orElseThrow().getStatus());
        SaveStaffEvaluationRequest normalStaff = rate(21, EvaluationClassification.EXCELLENT);
        assertThrows(BadRequestException.class, () -> evaluationService.rateUnitLeader(normalStaff));

        // Đơn vị rút lại rồi gửi lại thì kết quả Phòng TCCB đã nhập vẫn còn
        loginAs(unitManager);
        evaluationService.withdrawUnitEvaluations(YEAR);
        saveAll(EvaluationClassification.GOOD);
        evaluationService.submitUnitEvaluations(YEAR);

        loginAs(hrManager);
        hrService.approveUnitEvaluation(NEW_UNIT, YEAR);
        hrService.finalApproveUnit(NEW_UNIT, YEAR);
        assertEquals(EvaluationClassification.EXCELLENT, find(LEADER).orElseThrow().getClassification());
        assertEquals(EvaluationStatus.APPROVED, find(LEADER).orElseThrow().getStatus());
        assertThrows(BadRequestException.class, () -> evaluationService.rateUnitLeader(leader));
    }

    @Test
    @DisplayName("Bảng đã duyệt mà trưởng đơn vị chưa có xếp loại thì Phòng TCCB bổ sung được")
    void leader_ratedAfterApproval() {
        saveAll(EvaluationClassification.GOOD);
        evaluationService.submitUnitEvaluations(YEAR);
        loginAs(hrManager);
        hrService.approveUnitEvaluation(NEW_UNIT, YEAR);
        hrService.finalApproveUnit(NEW_UNIT, YEAR);
        evaluationService.rateUnitLeader(rate(LEADER, EvaluationClassification.GOOD));
        assertEquals(EvaluationStatus.APPROVED, find(LEADER).orElseThrow().getStatus());
        assertEquals(HR_USER, find(LEADER).orElseThrow().getHrReviewedBy());
        assertEquals(EvaluationStatus.APPROVED, evaluationService.getEvaluationSummaryByUnit(NEW_UNIT, YEAR).getStatus());
    }

    @Test
    @DisplayName("Người của Phòng TCCB cũng không tự xếp loại cho mình")
    void hrManager_cannotRateSelf() {
        loginAs(hrManager);
        lenient().when(employeeAccess.employeeIdOf(hrManager)).thenReturn(LEADER);
        SaveStaffEvaluationRequest own = rate(LEADER, EvaluationClassification.GOOD);
        assertThrows(ForbiddenException.class, () -> evaluationService.rateUnitLeader(own));
    }

    @Test
    @DisplayName("Cán bộ chỉ thấy kết quả đã duyệt của mình, người quản lý vẫn thấy bản đang xét")
    void employeeSeesOnlyApproved() {
        StaffEvaluation own = row(21, NEW_UNIT, EvaluationClassification.UNSATISFACTORY, EvaluationStatus.DRAFT);
        CustomUserDetails employee = user(21, "EMPLOYEE", NEW_UNIT);
        lenient().when(employeeAccess.employeeIdOf(employee)).thenReturn(21);

        assertFalse(evaluationService.getEmployeeEvaluations(21).isEmpty());
        loginAs(employee);
        for (EvaluationStatus status : List.of(EvaluationStatus.DRAFT, EvaluationStatus.SUBMITTED, EvaluationStatus.REJECTED)) {
            own.setStatus(status);
            assertTrue(evaluationService.getEmployeeEvaluations(21).isEmpty());
        }
        own.setStatus(EvaluationStatus.APPROVED);
        assertEquals(1, evaluationService.getEmployeeEvaluations(21).size());
    }
}
