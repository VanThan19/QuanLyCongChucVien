package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.response.AllUnitsEvaluationSummaryDTO.UnitEvaluationStatusItem;
import com.vanthan.congvienchuc.dto.response.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.response.HrUnitEvaluationDetailDTO;
import com.vanthan.congvienchuc.dto.request.TransferEmployeeRequest;
import com.vanthan.congvienchuc.dto.response.UnitHrOverviewDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vanthan.congvienchuc.dto.response.RetiringSoonEmployeeDTO;
import com.vanthan.congvienchuc.dto.request.SeparateEmployeeRequest;
import com.vanthan.congvienchuc.dto.response.SeparatedEmployeeDTO;

@Service
@RequiredArgsConstructor
public class HrManagerServiceImpl implements HrManagerService {

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final UserRepository userRepository;
    private final StaffEvaluationRepository staffEvaluationRepository;
    private final ProfileUpdateRequestRepository profileUpdateRequestRepository;
    private final WorkHistoryRepository workHistoryRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final RoleRepository roleRepository;
    private final AuditLogService auditLogService;
    private final StaffEvaluationService staffEvaluationService;
    private final EmployeeAccess employeeAccess;
    private final UnitEvaluationSheetLoader sheetLoader;
    private final EvaluationRules evaluationRules;

    @Override
    @Transactional(readOnly = true)
    public HrDashboardStatsDTO getDashboardStats() {
        List<Unit> units = unitRepository.findAll();
        List<User> users = userRepository.findAll();

        Map<Integer, User> unitLeaders = users.stream()
                .filter(u -> u.getUnitId() != null && u.getRoles().stream().anyMatch(r -> "UNIT_MANAGER".equals(r.getRoleCode())))
                .collect(Collectors.toMap(User::getUnitId, u -> u, (u1, u2) -> u1));

        int totalEmployees = 0;
        int totalDoctors = 0;
        int totalMasters = 0;
        int totalBachelors = 0;
        int totalPartyMembers = 0;
        int totalRetiringSoon = 0;
        LocalDate today = LocalDate.now();

        List<UnitHrOverviewDTO> unitOverviews = new ArrayList<>();

        for (Unit unit : units) {
            List<EmployeeProfile> staff = employeeProfileRepository
                    .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unit.getUnitId());

            int unitStaff = staff.size();
            int unitDoctors = 0;
            int unitMasters = 0;
            int unitBachelors = 0;
            int unitParty = 0;
            int unitRetiring = 0;

            for (EmployeeProfile emp : staff) {
                String edu = (emp.getHighestQualification() != null ? emp.getHighestQualification() : "").toLowerCase();
                String pos = (emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "").toLowerCase();

                if (edu.contains("tiến sĩ") || edu.contains("ts") || pos.contains("tiến sĩ") || pos.contains("phó giáo sư") || pos.contains("giáo sư")) {
                    unitDoctors++;
                } else if (edu.contains("thạc sĩ") || edu.contains("th.s") || pos.contains("thạc sĩ")) {
                    unitMasters++;
                } else {
                    unitBachelors++;
                }

                if (emp.getPartyJoinDate() != null) {
                    unitParty++;
                }

                if (RetirementSchedule.dueSoon(emp, today).isPresent()) {
                    unitRetiring++;
                }
            }

            totalEmployees += unitStaff;
            totalDoctors += unitDoctors;
            totalMasters += unitMasters;
            totalBachelors += unitBachelors;
            totalPartyMembers += unitParty;
            totalRetiringSoon += unitRetiring;

            User leader = unitLeaders.get(unit.getUnitId());
            double docPct = unitStaff > 0 ? Math.round((unitDoctors * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;
            double masPct = unitStaff > 0 ? Math.round((unitMasters * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;
            double partyPct = unitStaff > 0 ? Math.round((unitParty * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;

            unitOverviews.add(UnitHrOverviewDTO.builder()
                    .unitId(unit.getUnitId())
                    .unitName(unit.getUnitName())
                    .unitCode("DV" + String.format("%02d", unit.getUnitId()))
                    .leaderName(leader != null ? leader.getFullName() : "Chưa chỉ định")
                    .leaderEmail(leader != null ? leader.getEmail() : "")
                    .totalStaff(unitStaff)
                    .doctorCount(unitDoctors)
                    .doctorPercentage(docPct)
                    .masterCount(unitMasters)
                    .masterPercentage(masPct)
                    .bachelorCount(unitBachelors)
                    .partyMemberCount(unitParty)
                    .partyMemberPercentage(partyPct)
                    .retiringSoonCount(unitRetiring)
                    .build());
        }

        int pendingRequests = profileUpdateRequestRepository
                .findByRequestStatusOrderByRequestIdDesc(RequestStatus.PENDING).size();

        double totalDocPct = totalEmployees > 0 ? Math.round((totalDoctors * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;
        double totalMasPct = totalEmployees > 0 ? Math.round((totalMasters * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;
        double totalPartyPct = totalEmployees > 0 ? Math.round((totalPartyMembers * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;

        return HrDashboardStatsDTO.builder()
                .totalEmployees(totalEmployees)
                .totalUnits(units.size())
                .totalDoctors(totalDoctors)
                .doctorPercentage(totalDocPct)
                .totalMasters(totalMasters)
                .masterPercentage(totalMasPct)
                .totalBachelors(totalBachelors)
                .totalPartyMembers(totalPartyMembers)
                .partyMemberPercentage(totalPartyPct)
                .totalRetiringSoon(totalRetiringSoon)
                .pendingProfileRequests(pendingRequests)
                .pendingEvaluations(0)
                .unitOverviews(unitOverviews)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AllUnitsEvaluationSummaryDTO getAllUnitsEvaluationSummary(Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        List<Unit> units = unitRepository.findAll();
        List<User> users = userRepository.findAll();

        Map<Integer, User> unitLeaders = users.stream()
                .filter(u -> u.isActive() && u.getUnitId() != null
                        && u.getRoles().stream().anyMatch(r -> "UNIT_MANAGER".equals(r.getRoleCode())))
                .collect(Collectors.toMap(User::getUnitId, u -> u, (u1, u2) -> u1));

        CustomUserDetails viewer = employeeAccess.currentUserOrNull();
        Integer viewerEmployeeId = viewer == null ? null : employeeAccess.employeeIdOf(viewer);

        int submittedCount = 0;
        int approvedCount = 0;
        int rejectedCount = 0;
        int reviewedCount = 0;
        int draftCount = 0;
        int exceedingCount = 0;
        int totalStaffSchool = 0;
        int totalExcellentSchool = 0;

        Map<Integer, String> userFullNames = users.stream()
                .collect(Collectors.toMap(User::getUserId, User::getFullName, (a, b) -> a));

        List<UnitEvaluationStatusItem> items = new ArrayList<>();

        for (Unit unit : units) {
            UnitEvaluationSheet sheet = sheetLoader.load(unit.getUnitId(), evalYear);
            int staffCount = sheet.total();
            totalStaffSchool += staffCount;
            int excellent = sheet.excellent();
            EvaluationStatus status = sheet.status();
            String hrNote = null;
            Integer hrReviewedBy = null;
            LocalDateTime hrReviewedAt = null;

            for (StaffEvaluation ev : sheet.rows()) {
                if (ev.getHrNote() != null && !ev.getHrNote().isBlank()) {
                    hrNote = ev.getHrNote();
                }
                if (ev.getHrReviewedBy() != null) {
                    hrReviewedBy = ev.getHrReviewedBy();
                }
                if (ev.getHrReviewedAt() != null && (hrReviewedAt == null || ev.getHrReviewedAt().isAfter(hrReviewedAt))) {
                    hrReviewedAt = ev.getHrReviewedAt();
                }
            }

            // Tỷ lệ phải cùng mẫu số với trần: số người Hoàn thành tốt theo quy định mới, tổng số theo NĐ 90
            int capBase = sheet.scored() ? sheet.count(EvaluationClassification.GOOD) : staffCount;
            double excPct = capBase > 0 ? Math.round((excellent * 100.0 / capBase) * 10.0) / 10.0 : excellent > 0 ? 100.0 : 0.0;
            // Đơn vị đã duyệt không còn gì để sửa nên không cảnh báo, kể cả khi trước đây duyệt theo quy định cũ
            boolean isExceeding = status != EvaluationStatus.APPROVED && sheet.exceeding();

            if (isExceeding) exceedingCount++;
            if (status == EvaluationStatus.APPROVED) approvedCount++;
            else if (status == EvaluationStatus.SUBMITTED) submittedCount++;
            else if (status == EvaluationStatus.REJECTED) rejectedCount++;
            else if (status == EvaluationStatus.REVIEWED) reviewedCount++;
            else draftCount++;

            totalExcellentSchool += excellent;

            User leader = unitLeaders.get(unit.getUnitId());
            String statusLabel = switch (status) {
                case APPROVED -> "Đã duyệt Cấp Cơ Quan";
                case REVIEWED -> "Đã thẩm định, chờ phê duyệt";
                case SUBMITTED -> "Đã nộp chờ duyệt";
                case REJECTED -> "Đã trả về (Chờ sửa)";
                case DRAFT -> "Đang dự thảo";
            };

            items.add(UnitEvaluationStatusItem.builder()
                    .unitId(unit.getUnitId())
                    .unitName(unit.getUnitName())
                    .leaderName(leader != null ? leader.getFullName() : "Chưa có Trưởng đơn vị")
                    .awaitingBoard(awaitingBoard(sheet) != null)
                    .missingLeader(leader == null && staffCount > 0)
                    .viewerIsLeader(viewerEmployeeId != null && sheet.lines().stream()
                            .anyMatch(line -> line.leader() && viewerEmployeeId.equals(line.employee().getEmployeeId())))
                    .totalStaff(staffCount)
                    .excellentCount(excellent)
                    .excellentPercentage(excPct)
                    .goodCount(sheet.count(EvaluationClassification.GOOD))
                    .satisfactoryCount(sheet.count(EvaluationClassification.SATISFACTORY))
                    .unsatisfactoryCount(sheet.count(EvaluationClassification.UNSATISFACTORY))
                    .unratedCount(sheet.count(EvaluationClassification.UNRATED))
                    .maxExcellentAllowed(sheet.maxExcellent())
                    .isExceedingLimit(isExceeding)
                    .status(status)
                    .statusLabel(statusLabel)
                    .hrNote(hrNote)
                    .hrReviewedByName(hrReviewedBy != null ? userFullNames.get(hrReviewedBy) : null)
                    .hrReviewedAt(hrReviewedAt)
                    .build());
        }

        double schoolExcPct = totalStaffSchool > 0 ? Math.round((totalExcellentSchool * 100.0 / totalStaffSchool) * 10.0) / 10.0 : 0.0;

        return AllUnitsEvaluationSummaryDTO.builder()
                .evaluationYear(evalYear)
                .totalUnits(units.size())
                .submittedCount(submittedCount)
                .approvedCount(approvedCount)
                .rejectedCount(rejectedCount)
                .reviewedCount(reviewedCount)
                .draftCount(draftCount)
                .exceedingLimitCount(exceedingCount)
                .scored(evaluationRules.scored(evalYear))
                .totalSchoolStaff(totalStaffSchool)
                .totalSchoolExcellent(totalExcellentSchool)
                .schoolExcellentPercentage(schoolExcPct)
                .unitItems(items)
                .build();
    }

    @Override
    @Transactional
    public void approveUnitEvaluation(Integer unitId, Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);

        if (sheet.rows().isEmpty()) {
            throw new ResourceNotFoundException("Đơn vị này chưa có dữ liệu đánh giá năm " + evalYear);
        }
        if (sheet.status() == EvaluationStatus.APPROVED) {
            throw new BadRequestException("Đơn vị này đã được phê duyệt chính thức rồi.");
        }
        if (sheet.status() == EvaluationStatus.REVIEWED) {
            throw new BadRequestException("Đơn vị này đã được thẩm định, đang chờ Ban Giám hiệu phê duyệt.");
        }
        if (sheet.status() != EvaluationStatus.SUBMITTED) {
            throw new BadRequestException("Chỉ có thể phê duyệt đơn vị đang ở trạng thái Đã nộp chờ duyệt (SUBMITTED).");
        }
        if (sheet.exceeding()) {
            throw new BadRequestException(
                    "Đơn vị vượt tỷ lệ trần theo " + EvaluationRules.decree(sheet.scored()) + ": có " + sheet.excellent()
                    + " người xuất sắc, tối đa " + sheet.maxExcellent() + " người = " + sheet.capDescription()
                    + ". Không thể phê duyệt!");
        }
        List<String> blockers = staffEvaluationService.findApprovalBlockers(unitId, evalYear);
        if (!blockers.isEmpty()) {
            throw new BadRequestException("Chưa thể phê duyệt. " + String.join(" ", blockers));
        }
        moveRows(sheet, EvaluationStatus.SUBMITTED, EvaluationStatus.REVIEWED,
                employeeAccess.requireUser().getUser().getUserId());
        logEvaluation("REVIEW_EVALUATION", unitId, evalYear, sheet, null);
    }

    /**
     * Ban Giám hiệu duyệt bảng đã thẩm định. Bảng do chính Trưởng phòng TCCB xếp loại thì Phòng TCCB
     * không tự thẩm định được, nên Ban Giám hiệu duyệt thẳng từ trạng thái đã nộp.
     */
    private EvaluationStatus awaitingBoard(UnitEvaluationSheet sheet) {
        if (sheet.status() == EvaluationStatus.REVIEWED) {
            return EvaluationStatus.REVIEWED;
        }
        boolean ratedByHrManager = sheet.status() == EvaluationStatus.SUBMITTED && sheet.counted().stream()
                .filter(line -> !line.leader() && line.status() == EvaluationStatus.SUBMITTED)
                .map(line -> line.row().getEvaluatedBy())
                .filter(Objects::nonNull)
                .distinct()
                .anyMatch(userId -> userRepository.findById(userId)
                        .map(user -> user.getRoles().stream().anyMatch(role -> "HR_MANAGER".equals(role.getRoleCode())))
                        .orElse(false));
        return ratedByHrManager ? EvaluationStatus.SUBMITTED : null;
    }

    /** @return lý do chưa duyệt được, null nếu đã duyệt */
    private String tryFinalApprove(Integer unitId, int year, UnitEvaluationSheet sheet, EvaluationStatus from) {
        if (sheet.exceeding()) {
            return "Đơn vị vượt tỷ lệ trần: " + sheet.capDescription() + ".";
        }
        List<String> blockers = staffEvaluationService.findApprovalBlockers(unitId, year);
        if (!blockers.isEmpty()) {
            return String.join(" ", blockers);
        }
        moveRows(sheet, from, EvaluationStatus.APPROVED, employeeAccess.requireUser().getUser().getUserId());
        logEvaluation("APPROVE_EVALUATION", unitId, year, sheet, null);
        return null;
    }

    @Override
    @Transactional
    public void finalApproveUnit(Integer unitId, Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        EvaluationStatus from = awaitingBoard(sheet);
        if (from == null) {
            throw new BadRequestException("Chỉ phê duyệt được bảng đã được Phòng TCCB thẩm định.");
        }
        String refusal = tryFinalApprove(unitId, evalYear, sheet, from);
        if (refusal != null) {
            throw new BadRequestException("Chưa thể phê duyệt. " + refusal);
        }
    }

    @Override
    @Transactional
    public String finalApproveAll(Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        int approved = 0;
        List<String> skipped = new ArrayList<>();
        for (Unit unit : unitRepository.findAll()) {
            UnitEvaluationSheet sheet = sheetLoader.load(unit.getUnitId(), evalYear);
            EvaluationStatus from = awaitingBoard(sheet);
            if (from == null) continue;
            String refusal = tryFinalApprove(unit.getUnitId(), evalYear, sheet, from);
            if (refusal == null) {
                approved++;
            } else {
                skipped.add(unit.getUnitName() + ": " + refusal);
            }
        }
        String message = "Đã phê duyệt " + approved + " đơn vị.";
        return skipped.isEmpty() ? message : message + " Chưa duyệt được: " + String.join(" ", skipped);
    }

    @Override
    @Transactional
    public void finalRejectUnit(Integer unitId, Integer year, String reason) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        if (reason == null || reason.trim().isEmpty()) {
            throw new BadRequestException("Vui lòng nhập rõ lý do và góp ý trả về cho đơn vị.");
        }
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        EvaluationStatus from = awaitingBoard(sheet);
        if (from == null) {
            throw new BadRequestException("Chỉ trả về được bảng đang chờ Ban Giám hiệu phê duyệt.");
        }
        returnToUnit(unitId, evalYear, sheet, from, "Ban Giám hiệu: " + reason.trim());
    }

    private void returnToUnit(Integer unitId, int year, UnitEvaluationSheet sheet, EvaluationStatus from, String reason) {
        Integer reviewerId = employeeAccess.requireUser().getUser().getUserId();
        LocalDateTime now = LocalDateTime.now();
        List<StaffEvaluation> pending = sheet.rows(from);
        for (StaffEvaluation ev : pending) {
            ev.setStatus(EvaluationStatus.REJECTED);
            ev.setHrNote(reason);
            ev.setHrReviewedBy(reviewerId);
            ev.setHrReviewedAt(now);
            ev.setUpdatedAt(now);
        }
        staffEvaluationRepository.saveAll(pending);
        logEvaluation("REJECT_EVALUATION", unitId, year, sheet, reason);
    }

    private void logEvaluation(String action, Integer unitId, int year, UnitEvaluationSheet sheet, String reason) {
        String unitName = unitRepository.findById(unitId).map(Unit::getUnitName).orElse("Đơn vị " + unitId);
        auditLogService.logByCurrentUser(action, "UnitEvaluation", unitId + "-" + year, null,
                unitName + ", năm " + year + ": " + sheet.total() + " người, " + sheet.excellent() + " xuất sắc"
                        + (reason == null ? "" : ". Lý do trả về: " + reason));
    }

    /** Dòng đã duyệt trước đó giữ nguyên người duyệt và thời điểm duyệt. */
    private void moveRows(UnitEvaluationSheet sheet, EvaluationStatus from, EvaluationStatus to, Integer reviewerId) {
        LocalDateTime now = LocalDateTime.now();
        List<StaffEvaluation> submitted = new ArrayList<>();
        for (UnitEvaluationSheet.Line line : sheet.counted()) {
            if (line.status() != from) continue;
            StaffEvaluation ev = line.row();
            // Kết quả trưởng đơn vị tự nhập cho mình trước đây không được tính
            if (line.selfRated()) {
                ev.setClassification(EvaluationClassification.UNRATED);
                ev.setGeneralScore(null);
                ev.setResultScore(null);
                ev.setNote(null);
            }
            ev.setStatus(to);
            ev.setHrReviewedBy(reviewerId);
            ev.setHrReviewedAt(now);
            ev.setUpdatedAt(now);
            submitted.add(ev);
        }
        staffEvaluationRepository.saveAll(submitted);
    }

    @Override
    @Transactional
    public String approveAllUnitsEvaluation(Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        Integer reviewerId = employeeAccess.requireUser().getUser().getUserId();

        int approved = 0;
        List<String> skipped = new ArrayList<>();
        for (Unit unit : unitRepository.findAll()) {
            UnitEvaluationSheet sheet = sheetLoader.load(unit.getUnitId(), evalYear);
            if (sheet.status() != EvaluationStatus.SUBMITTED) continue;
            if (sheet.exceeding()) {
                skipped.add(unit.getUnitName() + ": vượt trần 20% xuất sắc.");
                continue;
            }
            List<String> blockers = staffEvaluationService.findApprovalBlockers(unit.getUnitId(), evalYear);
            if (!blockers.isEmpty()) {
                skipped.add(unit.getUnitName() + ": " + String.join(" ", blockers));
                continue;
            }
            moveRows(sheet, EvaluationStatus.SUBMITTED, EvaluationStatus.REVIEWED, reviewerId);
            logEvaluation("REVIEW_EVALUATION", unit.getUnitId(), evalYear, sheet, null);
            approved++;
        }
        String message = "Đã thẩm định " + approved + " đơn vị, chuyển Ban Giám hiệu phê duyệt.";
        return skipped.isEmpty() ? message : message + " Chưa thẩm định được: " + String.join(" ", skipped);
    }

    @Override
    @Transactional(readOnly = true)
    public HrUnitEvaluationDetailDTO getUnitEvaluationDetail(Integer unitId, Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        return HrUnitEvaluationDetailDTO.builder()
                .summary(staffEvaluationService.getEvaluationSummaryByUnit(unitId, evalYear))
                .items(staffEvaluationService.getUnitEvaluationsByUnit(unitId, evalYear))
                .build();
    }

    @Override
    @Transactional
    public void addEvaluationNote(Integer unitId, Integer year, String note) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        if (note == null || note.trim().isEmpty()) {
            throw new BadRequestException("Vui lòng nhập nội dung ghi chú thẩm định.");
        }
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        if (sheet.rows().isEmpty()) {
            throw new ResourceNotFoundException("Đơn vị chưa có bảng đánh giá thi đua năm " + evalYear);
        }

        EvaluationStatus status = sheet.status();
        if (status == EvaluationStatus.APPROVED) {
            throw new BadRequestException("Bảng đánh giá đã được phê duyệt chính thức và đóng băng, không thể sửa ghi chú.");
        }
        if (status == EvaluationStatus.DRAFT) {
            throw new BadRequestException("Đơn vị chưa gửi bảng đánh giá lên Phòng TCCB.");
        }

        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer reviewerId = currentUser.getUser().getUserId();
        LocalDateTime now = LocalDateTime.now();

        List<StaffEvaluation> pending = sheet.rows(status);
        for (StaffEvaluation ev : pending) {
            ev.setHrNote(note.trim());
            ev.setHrReviewedBy(reviewerId);
            ev.setHrReviewedAt(now);
            ev.setUpdatedAt(now);
        }
        staffEvaluationRepository.saveAll(pending);
    }

    @Override
    @Transactional
    public void rejectUnitEvaluation(Integer unitId, Integer year, String reason) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        if (reason == null || reason.trim().isEmpty()) {
            throw new BadRequestException("Vui lòng nhập rõ lý do và góp ý trả về cho đơn vị.");
        }
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        if (sheet.rows().isEmpty()) {
            throw new ResourceNotFoundException("Đơn vị chưa có bảng đánh giá thi đua năm " + evalYear);
        }

        EvaluationStatus status = sheet.status();
        if (status == EvaluationStatus.APPROVED) {
            throw new BadRequestException("Bảng đánh giá đã được phê duyệt chính thức và đóng băng, không thể trả về!");
        }
        if (status != EvaluationStatus.SUBMITTED) {
            throw new BadRequestException("Chỉ có thể trả về bảng đánh giá đang ở trạng thái Đã nộp chờ duyệt (SUBMITTED).");
        }

        returnToUnit(unitId, evalYear, sheet, EvaluationStatus.SUBMITTED, reason.trim());
    }

    @Override
    @Transactional
    public String transferEmployee(TransferEmployeeRequest request) {
        EmployeeProfile emp = employeeProfileRepository.findActiveById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ #" + request.getEmployeeId()));

        Unit targetUnit = unitRepository.findById(request.getTargetUnitId())
                .orElseThrow(() -> new ResourceNotFoundException("Đơn vị tiếp nhận không tồn tại #" + request.getTargetUnitId()));
        if (Boolean.FALSE.equals(targetUnit.getIsActive())) {
            throw new BadRequestException(targetUnit.getUnitName() + " đã ngừng hoạt động, không thể tiếp nhận cán bộ.");
        }
        if (Objects.equals(emp.getUnitId(), targetUnit.getUnitId())) {
            throw new BadRequestException("Cán bộ " + emp.getBirthName() + " đang công tác tại " + targetUnit.getUnitName()
                    + ". Vui lòng chọn đơn vị tiếp nhận khác.");
        }
        LocalDate effectiveDate = parseTransferDate(request.getEffectiveDate());

        String oldUnitName = unitRepository.findById(emp.getUnitId()).map(Unit::getUnitName).orElse("Đơn vị cũ");
        String decisionNumber = request.getDecisionNumber().trim();

        closeCurrentWork(emp.getEmployeeId(), oldUnitName, effectiveDate);

        emp.setUnitId(targetUnit.getUnitId());
        if (request.getNewPosition() != null && !request.getNewPosition().isBlank()) {
            emp.setCurrentPosition(request.getNewPosition().trim());
        }
        emp.setUpdatedAt(LocalDateTime.now());
        employeeProfileRepository.save(emp);

        // Tự động ghi nhận một mốc Quá trình công tác mới
        String desc = "Điều chuyển từ " + oldUnitName + " sang " + targetUnit.getUnitName() + " theo QĐ số " + decisionNumber;
        if (request.getTransferReason() != null && !request.getTransferReason().isBlank()) {
            desc += ". Lý do: " + request.getTransferReason().trim();
        }
        workHistoryRepository.save(WorkHistory.builder()
                .employeeId(emp.getEmployeeId())
                .fromDate(effectiveDate)
                .toDate(null)
                .positionTitle(emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "Cán bộ")
                .workingUnit(targetUnit.getUnitName())
                .jobDescription(desc)
                .build());

        auditLogService.logChange(employeeAccess.requireUser().getUser().getUserId(), "TRANSFER", "EmployeeProfile",
                String.valueOf(emp.getEmployeeId()), "Đơn vị: " + oldUnitName,
                "Đơn vị: " + targetUnit.getUnitName() + ", QĐ số " + decisionNumber
                        + ", hiệu lực từ " + effectiveDate.format(DATE_FORMAT), null);

        String message = "Đã điều chuyển " + emp.getBirthName() + " sang " + targetUnit.getUnitName() + ".";
        return moveAccount(emp, targetUnit.getUnitId())
                ? message + " Tài khoản của người này đã được gỡ vai trò Trưởng đơn vị của " + oldUnitName
                        + ". Nếu người này phụ trách đơn vị mới, nhờ Quản trị hệ thống gán lại vai trò."
                : message;
    }

    /** Hồ sơ đổi đơn vị ngay khi lưu, nên chỉ ghi nhận quyết định đã đến ngày hiệu lực. */
    private LocalDate parseTransferDate(String value) {
        LocalDate date;
        try {
            date = LocalDate.parse(value.trim());
        } catch (DateTimeParseException e) {
            throw new BadRequestException("Ngày hiệu lực không hợp lệ: " + value);
        }
        if (date.isAfter(LocalDate.now())) {
            throw new BadRequestException("Quyết định đến ngày " + date.format(DATE_FORMAT)
                    + " mới có hiệu lực. Hãy ghi nhận điều chuyển từ ngày đó trở đi.");
        }
        return date;
    }

    /** Kết thúc quá trình công tác ở đơn vị cũ vào ngày trước ngày điều chuyển. */
    private void closeCurrentWork(Integer employeeId, String oldUnitName, LocalDate effectiveDate) {
        List<WorkHistory> open = workHistoryRepository.findByEmployeeId(employeeId).stream()
                .filter(work -> work.getToDate() == null)
                .toList();
        List<WorkHistory> atOldUnit = open.stream()
                .filter(work -> work.getWorkingUnit() != null && work.getWorkingUnit().trim().equalsIgnoreCase(oldUnitName.trim()))
                .toList();
        // Tên đơn vị do cán bộ tự gõ có thể khác danh mục. Chỉ còn một mốc đang mở thì đó là công việc hiện tại,
        // nhiều mốc mà không mốc nào khớp tên thì không đoán.
        List<WorkHistory> current = atOldUnit.isEmpty() && open.size() == 1 ? open : atOldUnit;
        for (WorkHistory work : current) {
            LocalDate from = work.getFromDate();
            if (from != null && from.isAfter(effectiveDate)) {
                throw new BadRequestException("Ngày hiệu lực phải sau ngày bắt đầu công tác tại " + oldUnitName
                        + " (" + from.format(DATE_FORMAT) + ").");
            }
            LocalDate lastDay = effectiveDate.minusDays(1);
            work.setToDate(from != null && lastDay.isBefore(from) ? from : lastDay);
        }
        workHistoryRepository.saveAll(current);
    }

    /**
     * Tài khoản đi theo hồ sơ sang đơn vị mới. Vai trò trưởng đơn vị gắn với đơn vị cũ nên được gỡ.
     *
     * @return true nếu tài khoản vừa bị gỡ vai trò trưởng đơn vị
     */
    private boolean moveAccount(EmployeeProfile emp, Integer targetUnitId) {
        User user = accountOf(emp).orElse(null);
        if (user == null) {
            return false;
        }
        user.setUnitId(targetUnitId);
        boolean wasManager = user.getRoles().removeIf(role -> "UNIT_MANAGER".equals(role.getRoleCode()));
        if (user.getRoles().isEmpty()) {
            roleRepository.findByRoleCode("EMPLOYEE").ifPresent(user.getRoles()::add);
        }
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        return wasManager;
    }

    private Optional<User> accountOf(EmployeeProfile emp) {
        Optional<UserEmployeeLink> link = userEmployeeLinkRepository.findByEmployeeId(emp.getEmployeeId());
        if (link.isPresent()) {
            return userRepository.findById(link.get().getUserId());
        }
        // Chưa có liên kết thì tài khoản là tài khoản có tên đăng nhập trùng mã cán bộ
        return userRepository.findByUsernameWithRoles(emp.getEmployeeCode())
                .filter(user -> Objects.equals(employeeAccess.employeeIdOf(user), emp.getEmployeeId()));
    }

    @Override
    @Transactional
    public String separateEmployee(SeparateEmployeeRequest request) {
        EmployeeProfile emp = employeeProfileRepository.findActiveById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ #" + request.getEmployeeId()));
        CustomUserDetails currentUser = employeeAccess.requireUser();
        if (Objects.equals(emp.getEmployeeId(), employeeAccess.employeeIdOf(currentUser))) {
            throw new ForbiddenException("Bạn không được tự ghi quyết định nghỉ của chính mình.");
        }
        LocalDate date = request.getLeaveDate();
        if (date.isAfter(LocalDate.now())) {
            throw new BadRequestException("Quyết định đến ngày " + date.format(DATE_FORMAT)
                    + " mới có hiệu lực. Hãy ghi nhận từ ngày đó trở đi.");
        }
        String label = switch (request.getLeaveType()) {
            case "RETIRED" -> "Nghỉ hưu";
            case "RESIGNED" -> "Thôi việc";
            default -> "Chuyển công tác ra ngoài cơ quan";
        };
        String unitName = unitRepository.findById(emp.getUnitId()).map(Unit::getUnitName).orElse("Đơn vị cũ");
        closeCurrentWork(emp.getEmployeeId(), unitName, date);

        emp.setLeaveType(request.getLeaveType());
        emp.setLeaveDate(date);
        emp.setLeaveDecisionNumber(request.getDecisionNumber().trim());
        emp.setDeleted(true);
        emp.setDeletedAt(LocalDateTime.now());
        employeeProfileRepository.save(emp);

        Optional<User> account = accountOf(emp);
        account.ifPresent(user -> {
            user.setActive(false);
            user.setUpdatedAt(LocalDateTime.now());
            userRepository.save(user);
        });

        auditLogService.logChange(currentUser.getUser().getUserId(), "SEPARATE", "EmployeeProfile",
                String.valueOf(emp.getEmployeeId()), "Đang công tác tại " + unitName,
                label + " từ " + date.format(DATE_FORMAT) + ", QĐ số " + emp.getLeaveDecisionNumber(), null);
        return "Đã ghi nhận " + label.toLowerCase() + " đối với " + emp.getBirthName() + "."
                + (account.isPresent() ? " Tài khoản đăng nhập đã bị khóa." : "");
    }

    @Override
    @Transactional(readOnly = true)
    public List<SeparatedEmployeeDTO> getSeparatedEmployees() {
        Map<Integer, String> unitNames = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
        return employeeProfileRepository.findByLeaveTypeIsNotNullAndDeletedTrueOrderByLeaveDateDesc().stream()
                .map(emp -> new SeparatedEmployeeDTO(
                        emp.getEmployeeId(), emp.getEmployeeCode(), emp.getBirthName(), unitNames.get(emp.getUnitId()),
                        emp.getLeaveType(), emp.getLeaveDate(), emp.getLeaveDecisionNumber()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RetiringSoonEmployeeDTO> getRetiringSoonEmployees() {
        List<Unit> units = unitRepository.findAll();
        Map<Integer, String> unitNameMap = units.stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));

        List<EmployeeProfile> employees = employeeProfileRepository.findAll();
        LocalDate today = LocalDate.now();

        List<RetiringSoonEmployeeDTO> result = new ArrayList<>();

        for (EmployeeProfile emp : employees) {
            RetirementSchedule schedule = RetirementSchedule.dueSoon(emp, today).orElse(null);
            if (schedule != null) {
                result.add(RetiringSoonEmployeeDTO.builder()
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .birthName(emp.getBirthName())
                        .gender(emp.getGender() != null ? emp.getGender() : "Nam")
                        .dateOfBirth(emp.getDateOfBirth())
                        .unitId(emp.getUnitId())
                        .unitName(emp.getUnitId() != null ? unitNameMap.getOrDefault(emp.getUnitId(), "Chưa phân đơn vị") : "Chưa phân đơn vị")
                        .currentPosition(emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "Cán bộ")
                        .civilServiceRank(emp.getCivilServiceRank())
                        .highestQualification(emp.getHighestQualification())
                        .currentAge(Period.between(emp.getDateOfBirth(), today).getYears())
                        .retirementAgeLabel(schedule.ageLabel())
                        .retirementDate(schedule.retirementDate())
                        .yearsLeft(schedule.yearsLeft(today))
                        .timeLeftLabel(schedule.timeLeftLabel(today))
                        .build());
            }
        }

        result.sort(Comparator.comparing(RetiringSoonEmployeeDTO::getRetirementDate));

        return result;
    }
}
