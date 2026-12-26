package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.request.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.response.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.response.StaffEvaluationDTO;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import com.vanthan.congvienchuc.service.UnitEvaluationSheet.Kind;
import com.vanthan.congvienchuc.service.UnitEvaluationSheet.Line;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StaffEvaluationServiceImpl implements StaffEvaluationService {

    private final StaffEvaluationRepository staffEvaluationRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final UserRepository userRepository;
    private final DisciplineAndRewardRepository disciplineAndRewardRepository;
    private final EmployeeAccess employeeAccess;
    private final UnitEvaluationSheetLoader sheetLoader;
    private final AuditLogService auditLogService;
    private final EvaluationRules evaluationRules;

    /** Chỉ trưởng đơn vị lập bảng xếp loại. Trưởng phòng TCCB thẩm định và duyệt, không lập thay đơn vị. */
    private Integer resolveCurrentUnitId(CustomUserDetails currentUser) {
        if (!currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            throw new ForbiddenException("Bạn không có quyền quản lý đánh giá thi đua");
        }
        Integer unitId = currentUser.getUser().getUnitId();
        if (unitId == null) {
            throw new ForbiddenException("Tài khoản chưa được gán đơn vị công tác phụ trách");
        }
        return unitId;
    }

    private String getClassificationLabel(EvaluationClassification classification) {
        if (classification == null) return "Chưa đánh giá";
        return switch (classification) {
            case EXCELLENT -> "Hoàn thành xuất sắc nhiệm vụ";
            case GOOD -> "Hoàn thành tốt nhiệm vụ";
            case SATISFACTORY -> "Hoàn thành nhiệm vụ";
            case UNSATISFACTORY -> "Không hoàn thành nhiệm vụ";
            case UNRATED -> "Chưa đánh giá";
        };
    }

    private String getStatusLabel(EvaluationStatus status) {
        if (status == null) return "Dự thảo";
        return switch (status) {
            case DRAFT -> "Dự thảo (Đang xét)";
            case SUBMITTED -> "Đã gửi Phòng TCCB";
            case REVIEWED -> "Đã thẩm định, chờ Ban Giám hiệu";
            case REJECTED -> "Bị trả về (Cần sửa)";
            case APPROVED -> "Đã phê duyệt chính thức";
        };
    }

    private int resolveYear(Integer year) {
        return (year != null && year > 1900) ? year : LocalDate.now().getYear();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffEvaluationDTO> getUnitEvaluations(Integer year) {
        return getUnitEvaluationsByUnit(resolveCurrentUnitId(employeeAccess.requireUser()), year);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffEvaluationDTO> getUnitEvaluationsByUnit(Integer unitId, Integer year) {
        int evalYear = resolveYear(year);
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        Map<Integer, String> unitNames = new HashMap<>();
        Map<Integer, String> userNames = new HashMap<>();

        return sheet.lines().stream()
                .map(line -> toDto(line, unitId, evalYear, unitNames, userNames))
                .toList();
    }

    private StaffEvaluationDTO toDto(
            Line line, Integer unitId, int evalYear, Map<Integer, String> unitNames, Map<Integer, String> userNames) {
        EmployeeProfile emp = line.employee();
        StaffEvaluation row = line.selfRated() ? null : line.row();
        return StaffEvaluationDTO.builder()
                .evaluationId(row != null ? row.getEvaluationId() : null)
                .employeeId(emp.getEmployeeId())
                .employeeCode(emp.getEmployeeCode())
                .fullName(emp.getBirthName())
                .gender(emp.getGender())
                .currentPosition(emp.getCurrentPosition())
                .civilServiceRank(emp.getCivilServiceRank())
                .highestQualification(emp.getHighestQualification())
                .unitId(unitId)
                .unitName(unitName(unitId, unitNames))
                .evaluationYear(evalYear)
                .classification(line.classification())
                .classificationLabel(getClassificationLabel(line.classification()))
                .note(row != null ? row.getNote() : null)
                .generalScore(row != null ? row.getGeneralScore() : null)
                .resultScore(row != null ? row.getResultScore() : null)
                .scored(evaluationRules.scored(evalYear))
                .status(line.status())
                .statusLabel(getStatusLabel(line.status()))
                .evaluatedBy(row != null ? row.getEvaluatedBy() : null)
                .evaluatedByName(row != null ? evaluatorName(row.getEvaluatedBy(), userNames) : null)
                .evaluatedAt(row != null ? row.getEvaluatedAt() : null)
                .unitLeader(line.leader())
                .ratedByOtherUnit(line.kind() == Kind.RATED_ELSEWHERE)
                .transferredOut(line.kind() == Kind.MOVED_AWAY)
                .transferNote(transferNote(line, unitNames))
                .build();
    }

    private String transferNote(Line line, Map<Integer, String> unitNames) {
        if (line.kind() == Kind.RATED_ELSEWHERE) {
            return "Đã được duyệt tại " + unitName(line.row().getUnitId(), unitNames) + ", không tính vào tỷ lệ của đơn vị này";
        }
        if (line.kind() == Kind.MOVED_AWAY) {
            return line.employee().isDeleted()
                    ? "Không còn hồ sơ tại cơ quan"
                    : "Đã chuyển sang " + unitName(line.employee().getUnitId(), unitNames);
        }
        if (line.takenOver()) {
            return "Chuyển đến từ " + unitName(line.row().getUnitId(), unitNames) + ", đơn vị này đánh giá tiếp";
        }
        return null;
    }

    private String unitName(Integer unitId, Map<Integer, String> cache) {
        if (unitId == null) {
            return "đơn vị khác";
        }
        return cache.computeIfAbsent(unitId, id -> unitRepository.findById(id)
                .map(Unit::getUnitName)
                .orElse("Đơn vị #" + id));
    }

    private String evaluatorName(Integer userId, Map<Integer, String> cache) {
        if (userId == null) {
            return null;
        }
        return cache.computeIfAbsent(userId, id -> userRepository.findById(id)
                .map(User::getFullName)
                .orElse("Người đánh giá #" + id));
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluationSummaryDTO getEvaluationSummary(Integer year) {
        return getEvaluationSummaryByUnit(resolveCurrentUnitId(employeeAccess.requireUser()), year);
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluationSummaryDTO getEvaluationSummaryByUnit(Integer unitId, Integer year) {
        int evalYear = resolveYear(year);
        return summarize(sheetLoader.load(unitId, evalYear), evalYear);
    }

    private EvaluationSummaryDTO summarize(UnitEvaluationSheet sheet, int evalYear) {
        LocalDateTime submittedAt = null;
        LocalDateTime rejectedAt = null;
        LocalDateTime approvedAt = null;
        String hrNote = null;
        Integer hrReviewedBy = null;
        LocalDateTime hrReviewedAt = null;

        for (StaffEvaluation ev : sheet.rows()) {
            if (ev.getStatus() == EvaluationStatus.APPROVED) {
                approvedAt = latest(approvedAt, ev.getHrReviewedAt());
            } else if (ev.getStatus() == EvaluationStatus.REJECTED) {
                rejectedAt = latest(rejectedAt, ev.getHrReviewedAt());
            } else if (ev.getStatus() == EvaluationStatus.SUBMITTED) {
                submittedAt = latest(submittedAt, ev.getUpdatedAt());
            }
            if (ev.getHrNote() != null && !ev.getHrNote().isBlank()) {
                hrNote = ev.getHrNote();
            }
            if (ev.getHrReviewedBy() != null) {
                hrReviewedBy = ev.getHrReviewedBy();
            }
            hrReviewedAt = latest(hrReviewedAt, ev.getHrReviewedAt());
        }

        String hrReviewedByName = hrReviewedBy != null
                ? userRepository.findById(hrReviewedBy).map(User::getFullName).orElse("Phòng TCCB")
                : null;

        int totalStaff = sheet.total();
        int unrated = sheet.count(EvaluationClassification.UNRATED);
        double excellentPercentage = totalStaff > 0 ? (sheet.excellent() * 100.0 / totalStaff) : 0.0;
        EvaluationStatus status = sheet.status();

        return EvaluationSummaryDTO.builder()
                .evaluationYear(evalYear)
                .unitId(sheet.unitId())
                .unitName(unitName(sheet.unitId(), new HashMap<>()))
                .totalStaff(totalStaff)
                .ratedStaff(totalStaff - unrated)
                .excellentCount(sheet.excellent())
                .goodCount(sheet.count(EvaluationClassification.GOOD))
                .satisfactoryCount(sheet.count(EvaluationClassification.SATISFACTORY))
                .unsatisfactoryCount(sheet.count(EvaluationClassification.UNSATISFACTORY))
                .unratedCount(unrated)
                .excellentPercentage(Math.round(excellentPercentage * 10.0) / 10.0)
                .maxExcellentAllowed(sheet.maxExcellent())
                .scored(sheet.scored())
                .isExceedingLimit(sheet.exceeding())
                .status(status)
                .statusLabel(getStatusLabel(status))
                .isLocked(status == EvaluationStatus.SUBMITTED || status == EvaluationStatus.REVIEWED
                        || status == EvaluationStatus.APPROVED)
                .canWithdraw(status == EvaluationStatus.SUBMITTED)
                .hrNote(hrNote)
                .hrReviewedByName(hrReviewedByName)
                .hrReviewedAt(hrReviewedAt)
                .submittedAt(submittedAt)
                .rejectedAt(rejectedAt)
                .approvedAt(approvedAt)
                .build();
    }

    private LocalDateTime latest(LocalDateTime current, LocalDateTime candidate) {
        if (candidate == null) return current;
        return current == null || candidate.isAfter(current) ? candidate : current;
    }

    @Override
    @Transactional
    public StaffEvaluationDTO saveSingleEvaluation(SaveStaffEvaluationRequest request) {
        saveItems(request.getEvaluationYear(), List.of(request), true);
        return getUnitEvaluations(request.getEvaluationYear()).stream()
                .filter(item -> Objects.equals(item.getEmployeeId(), request.getEmployeeId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin cán bộ"));
    }

    @Override
    @Transactional
    public List<StaffEvaluationDTO> batchSaveEvaluations(BatchSaveEvaluationsRequest request) {
        saveItems(request.getEvaluationYear(), request.getItems(), false);
        return getUnitEvaluations(request.getEvaluationYear());
    }

    /** @param strict true thì báo lỗi khi gặp người không được đánh giá, false thì bỏ qua người đó. */
    private void saveItems(Integer year, List<SaveStaffEvaluationRequest> items, boolean strict) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);
        Integer ownEmployeeId = employeeAccess.employeeIdOf(currentUser);
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, year);

        EvaluationStatus unitStatus = sheet.status();
        if (unitStatus == EvaluationStatus.SUBMITTED) {
            throw new BadRequestException("Bảng đánh giá thi đua năm " + year + " đang gửi chờ Phòng TCCB duyệt. Vui lòng rút lại về Dự thảo nếu cần chỉnh sửa!");
        }
        if (unitStatus == EvaluationStatus.REVIEWED) {
            throw new BadRequestException("Bảng đánh giá năm " + year + " đã được thẩm định và đang chờ Ban Giám hiệu phê duyệt, không thể sửa.");
        }
        boolean supplement = unitStatus == EvaluationStatus.APPROVED;

        int excellent = sheet.excellent();
        int good = sheet.count(EvaluationClassification.GOOD);
        LocalDateTime now = LocalDateTime.now();
        for (SaveStaffEvaluationRequest item : items) {
            Line line = sheet.find(item.getEmployeeId()).orElse(null);
            String refusal = refusalReason(line, ownEmployeeId, year);
            if (refusal != null) {
                if (strict) {
                    throw new ForbiddenException(refusal);
                }
                continue;
            }

            EvaluationClassification next = item.getClassification();
            if (supplement && (next == null || next == EvaluationClassification.UNRATED)) {
                continue;
            }
            excellent += change(line.classification(), next, EvaluationClassification.EXCELLENT);
            good += change(line.classification(), next, EvaluationClassification.GOOD);
            requireNoDiscipline(line.employee(), next, year);

            StaffEvaluation eval = rowForUnit(line, unitId, year);
            evaluationRules.apply(eval, item, isDisciplined(line.employee(), year));
            eval.setNote(item.getNote());
            // Lưu bảng luôn là dự thảo, chỉ thao tác gửi duyệt và Phòng TCCB mới đổi được trạng thái
            if (supplement) {
                eval.setStatus(EvaluationStatus.SUBMITTED);
                clearHrReview(eval);
            } else {
                eval.setStatus(EvaluationStatus.DRAFT);
            }
            eval.setEvaluatedBy(currentUser.getUser().getUserId());
            eval.setEvaluatedAt(now);
            staffEvaluationRepository.save(eval);
        }

        // Báo lỗi ở đây thì cả giao dịch được hoàn lại
        if (supplement && sheet.breaksCap(excellent, good)) {
            throw new BadRequestException("Đánh giá bổ sung vượt quá tỷ lệ trần " + sheet.capDescription() + ".");
        }
    }

    private int change(EvaluationClassification before, EvaluationClassification after, EvaluationClassification counted) {
        return (after == counted ? 1 : 0) - (before == counted ? 1 : 0);
    }

    private String refusalReason(Line line, Integer ownEmployeeId, Integer year) {
        if (line == null || line.kind() == Kind.MOVED_AWAY) {
            return "Chỉ được đánh giá cán bộ trực thuộc đơn vị mình";
        }
        if (line.closed()) {
            return "Cán bộ này đã có kết quả được phê duyệt chính thức năm " + year + ", không thể chỉnh sửa!";
        }
        if (!line.editableByUnit() || Objects.equals(line.employee().getEmployeeId(), ownEmployeeId)) {
            return "Trưởng đơn vị không tự xếp loại cho mình. Kết quả của trưởng đơn vị do Phòng TCCB xếp loại khi thẩm định.";
        }
        return null;
    }

    /** Dòng kết quả để ghi. Người chuyển đến chưa có kết quả duyệt thì dòng cũ được chuyển về đơn vị này. */
    private StaffEvaluation rowForUnit(Line line, Integer unitId, Integer year) {
        StaffEvaluation row = line.row();
        if (row == null) {
            return StaffEvaluation.builder()
                    .employeeId(line.employee().getEmployeeId())
                    .unitId(unitId)
                    .evaluationYear(year)
                    .classification(EvaluationClassification.UNRATED)
                    .status(EvaluationStatus.DRAFT)
                    .build();
        }
        if (line.takenOver()) {
            row.setUnitId(unitId);
            row.setStatus(EvaluationStatus.DRAFT);
            clearHrReview(row);
        }
        return row;
    }

    private void clearHrReview(StaffEvaluation eval) {
        eval.setHrNote(null);
        eval.setHrReviewedBy(null);
        eval.setHrReviewedAt(null);
    }

    private void requireNoDiscipline(EmployeeProfile emp, EvaluationClassification classification, int year) {
        String conflict = disciplineConflict(emp, classification, year);
        if (conflict != null) {
            throw new BadRequestException(conflict);
        }
    }

    /**
     * Ràng buộc kỷ luật. Quy định mới: bị kỷ luật trong năm đánh giá thì xếp Không hoàn thành nhiệm vụ
     * (khoản 4 Điều 12 NĐ 233/2026). NĐ 90: không được xếp loại Tốt hoặc Xuất sắc. Trả về null nếu hợp lệ.
     */
    private String disciplineConflict(EmployeeProfile emp, EvaluationClassification classification, int year) {
        boolean scored = evaluationRules.scored(year);
        if (classification == null || classification == EvaluationClassification.UNRATED
                || classification == EvaluationClassification.UNSATISFACTORY
                || (!scored && classification == EvaluationClassification.SATISFACTORY)) {
            return null;
        }
        if (scored) {
            return disciplineInYear(emp, year)
                    .map(disc -> "Cán bộ " + emp.getBirthName() + " bị kỷ luật trong năm " + year + " (" + disc.getCategory()
                            + " theo Quyết định số " + disc.getDecisionNumber()
                            + ") nên phải xếp loại Không hoàn thành nhiệm vụ (" + EvaluationRules.decree(true) + ").")
                    .orElse(null);
        }
        LocalDate today = LocalDate.now();
        List<DisciplineAndReward> disciplines = disciplineAndRewardRepository.findDisciplinesAffectingYear(
                        emp.getEmployeeId(), LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31), today).stream()
                // Quyết định từ năm trước để trống ngày hết hạn hoặc ghi quá 12 tháng thì không còn hiệu lực
                .filter(record -> record.getDecisionDate().getYear() == year || record.getEffectiveDate().getYear() == year
                        || record.isDisciplineInForce(today))
                .toList();
        if (disciplines.isEmpty()) {
            return null;
        }
        DisciplineAndReward disc = disciplines.get(0);
        return "Cán bộ " + emp.getBirthName() + " bị kỷ luật trong năm " + year + " hoặc đang thi hành kỷ luật (" + disc.getCategory()
                + " theo Quyết định số " + disc.getDecisionNumber()
                + ") nên không được xếp loại Hoàn thành tốt hoặc Xuất sắc nhiệm vụ (Nghị định 90/2020/NĐ-CP).";
    }

    private boolean isDisciplined(EmployeeProfile emp, int year) {
        return evaluationRules.scored(year) && disciplineInYear(emp, year).isPresent();
    }

    /** Quyết định kỷ luật ban hành hoặc có hiệu lực trong chính năm đánh giá. */
    private Optional<DisciplineAndReward> disciplineInYear(EmployeeProfile emp, int year) {
        return disciplineAndRewardRepository.findDisciplinesAffectingYear(
                        emp.getEmployeeId(), LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31), LocalDate.now()).stream()
                .filter(record -> (record.getDecisionDate() != null && record.getDecisionDate().getYear() == year)
                        || record.getEffectiveDate().getYear() == year)
                .findFirst();
    }

    /** Lý do chưa thể gửi hoặc duyệt các dòng đã cho. Trưởng đơn vị do Phòng TCCB xếp loại nên không tính là thiếu. */
    private List<String> findBlockers(List<Line> lines, Integer ownEmployeeId, int year) {
        List<String> blockers = new ArrayList<>();
        List<String> unrated = lines.stream()
                .filter(line -> !line.leader() && line.classification() == EvaluationClassification.UNRATED)
                .filter(line -> !Objects.equals(line.employee().getEmployeeId(), ownEmployeeId))
                .map(line -> line.employee().getBirthName())
                .toList();
        if (!unrated.isEmpty()) {
            blockers.add("Còn " + unrated.size() + " cán bộ chưa được xếp loại: " + String.join(", ", unrated) + ".");
        }
        lines.stream()
                .map(line -> disciplineConflict(line.employee(), line.classification(), year))
                .filter(Objects::nonNull)
                .forEach(blockers::add);
        return blockers;
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> findApprovalBlockers(Integer unitId, Integer year) {
        int evalYear = resolveYear(year);
        // Chỉ xét các dòng sắp được duyệt. Người mới chuyển đến sau khi gửi bảng sẽ được đánh giá bổ sung
        List<Line> submitted = sheetLoader.load(unitId, evalYear).counted().stream()
                .filter(line -> line.status() == EvaluationStatus.SUBMITTED || line.status() == EvaluationStatus.REVIEWED)
                .toList();
        CustomUserDetails reviewer = employeeAccess.requireUser();
        List<String> blockers = findBlockers(submitted, employeeAccess.employeeIdOf(reviewer), evalYear);
        // Người kiêm Trưởng đơn vị và Trưởng phòng TCCB không tự duyệt bảng do mình lập
        if (submitted.stream().anyMatch(line -> !line.leader()
                && Objects.equals(line.row().getEvaluatedBy(), reviewer.getUser().getUserId()))) {
            blockers.add("Bạn là người xếp loại bảng này nên không được tự duyệt. Hãy để người khác có vai trò Trưởng phòng TCCB duyệt.");
        }
        return blockers;
    }

    @Override
    @Transactional
    public void rateUnitLeader(SaveStaffEvaluationRequest request) {
        CustomUserDetails reviewer = employeeAccess.requireUser();
        Integer employeeId = request.getEmployeeId();
        int year = resolveYear(request.getEvaluationYear());
        if (Objects.equals(employeeId, employeeAccess.employeeIdOf(reviewer))) {
            throw new ForbiddenException("Bạn không được tự xếp loại cho chính mình");
        }
        if (request.getClassification() == EvaluationClassification.UNRATED) {
            throw new BadRequestException("Vui lòng chọn một mức xếp loại");
        }

        EmployeeProfile emp = employeeProfileRepository.findActiveById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ ID: " + employeeId));
        UnitEvaluationSheet sheet = sheetLoader.load(emp.getUnitId(), year);
        Line line = sheet.find(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ trong bảng đánh giá của đơn vị"));
        if (!line.leader()) {
            throw new BadRequestException("Phòng TCCB chỉ xếp loại trưởng đơn vị. Cán bộ khác do trưởng đơn vị xếp loại.");
        }
        if (line.closed()) {
            throw new BadRequestException("Trưởng đơn vị đã có kết quả được phê duyệt chính thức năm " + year + ", không thể chỉnh sửa!");
        }
        EvaluationStatus unitStatus = sheet.status();
        if (unitStatus != EvaluationStatus.SUBMITTED && unitStatus != EvaluationStatus.REVIEWED
                && unitStatus != EvaluationStatus.APPROVED) {
            throw new BadRequestException("Đơn vị chưa gửi bảng đánh giá năm " + year + " lên Phòng TCCB.");
        }
        if (sheet.breaksCap(
                sheet.excellent() + change(line.classification(), request.getClassification(), EvaluationClassification.EXCELLENT),
                sheet.count(EvaluationClassification.GOOD)
                        + change(line.classification(), request.getClassification(), EvaluationClassification.GOOD))) {
            throw new BadRequestException("Vượt quá tỷ lệ trần Hoàn thành xuất sắc nhiệm vụ của đơn vị: " + sheet.capDescription() + ".");
        }
        requireNoDiscipline(emp, request.getClassification(), year);

        Integer reviewerId = reviewer.getUser().getUserId();
        LocalDateTime now = LocalDateTime.now();
        StaffEvaluation eval = rowForUnit(line, emp.getUnitId(), year);
        String before = describe(emp, year, line.classification());
        evaluationRules.apply(eval, request, isDisciplined(emp, year));
        eval.setNote(request.getNote());
        eval.setEvaluatedBy(reviewerId);
        eval.setEvaluatedAt(now);
        // Bảng chờ duyệt lần đầu thì duyệt chung cả bảng, kỳ đã duyệt rồi thì kết quả này có hiệu lực ngay
        boolean periodApproved = !sheet.rows(EvaluationStatus.APPROVED).isEmpty();
        eval.setStatus(periodApproved ? EvaluationStatus.APPROVED
                : unitStatus == EvaluationStatus.REVIEWED ? EvaluationStatus.REVIEWED : EvaluationStatus.SUBMITTED);
        if (periodApproved) {
            eval.setHrReviewedBy(reviewerId);
            eval.setHrReviewedAt(now);
        }
        eval.setUpdatedAt(now);
        staffEvaluationRepository.save(eval);
        auditLogService.logByCurrentUser("RATE_UNIT_LEADER", "StaffEvaluation", employeeId + "-" + year,
                before, describe(emp, year, request.getClassification()));
    }

    private String describe(EmployeeProfile emp, int year, EvaluationClassification classification) {
        return AuditText.of(emp, "năm", year, "xếp loại", getClassificationLabel(classification));
    }

    private void logUnitAction(String action, Integer unitId, int year, UnitEvaluationSheet sheet) {
        String unitName = unitRepository.findById(unitId).map(Unit::getUnitName).orElse("Đơn vị " + unitId);
        auditLogService.logByCurrentUser(action, "UnitEvaluation", unitId + "-" + year, null,
                unitName + ", năm " + year + ": " + sheet.total() + " người, " + sheet.excellent() + " xuất sắc");
    }

    @Override
    @Transactional
    public EvaluationSummaryDTO submitUnitEvaluations(Integer year) {
        int evalYear = resolveYear(year);
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);
        EvaluationStatus unitStatus = sheet.status();

        if (unitStatus == EvaluationStatus.APPROVED) {
            throw new BadRequestException("Bảng đánh giá năm " + evalYear + " đã được phê duyệt chính thức, không thể gửi lại!");
        }
        if (unitStatus == EvaluationStatus.REVIEWED) {
            throw new BadRequestException("Bảng đánh giá năm " + evalYear + " đang chờ Ban Giám hiệu phê duyệt, không thể gửi lại.");
        }
        if (sheet.exceeding()) {
            throw new BadRequestException(
                    "Đang có " + sheet.excellent() + " người Hoàn thành xuất sắc nhiệm vụ, vượt mức trần " + sheet.maxExcellent()
                    + " người = " + sheet.capDescription() + ". Vui lòng điều chỉnh lại trước khi gửi!");
        }
        List<Line> toSubmit = sheet.lines().stream()
                .filter(line -> line.kind() == Kind.OWN && line.status() != EvaluationStatus.APPROVED)
                .toList();
        List<String> blockers = findBlockers(toSubmit, employeeAccess.employeeIdOf(currentUser), evalYear);
        List<String> unscored = toSubmit.stream()
                .filter(line -> sheet.scored() && !line.leader() && !line.selfRated()
                        && line.classification() != EvaluationClassification.UNRATED
                        && line.row().getGeneralScore() == null)
                .map(line -> line.employee().getBirthName())
                .toList();
        if (!unscored.isEmpty()) {
            blockers.add("Chưa chấm điểm cho: " + String.join(", ", unscored) + ".");
        }
        if (!blockers.isEmpty()) {
            throw new BadRequestException("Chưa thể gửi bảng đánh giá. " + String.join(" ", blockers));
        }

        List<StaffEvaluation> toSave = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        for (Line line : toSubmit) {
            StaffEvaluation eval = rowForUnit(line, unitId, evalYear);
            if (eval.getEvaluatedBy() == null) {
                eval.setEvaluatedBy(currentUser.getUser().getUserId());
                eval.setEvaluatedAt(now);
            }
            if (line.selfRated()) {
                eval.setClassification(EvaluationClassification.UNRATED);
                eval.setGeneralScore(null);
                eval.setResultScore(null);
                eval.setNote(null);
            }
            eval.setStatus(EvaluationStatus.SUBMITTED);
            // Khi nộp lại từ REJECTED hoặc nộp mới, reset ghi chú từ chối cũ
            if (unitStatus == EvaluationStatus.REJECTED) {
                clearHrReview(eval);
            }
            eval.setUpdatedAt(now);
            toSave.add(eval);
        }
        staffEvaluationRepository.saveAll(toSave);
        logUnitAction("SUBMIT_EVALUATION", unitId, evalYear, sheet);

        return getEvaluationSummaryByUnit(unitId, evalYear);
    }

    @Override
    @Transactional
    public EvaluationSummaryDTO withdrawUnitEvaluations(Integer year) {
        int evalYear = resolveYear(year);
        Integer unitId = resolveCurrentUnitId(employeeAccess.requireUser());
        UnitEvaluationSheet sheet = sheetLoader.load(unitId, evalYear);

        if (sheet.status() == EvaluationStatus.APPROVED) {
            throw new BadRequestException("Kết quả thi đua năm " + evalYear + " đã được Hội đồng Cấp Cơ Quan phê duyệt chính thức và đóng băng, không thể rút lại!");
        }
        if (sheet.status() != EvaluationStatus.SUBMITTED) {
            throw new BadRequestException("Chỉ có thể rút lại bảng đánh giá đang ở trạng thái Đã gửi Phòng TCCB!");
        }

        LocalDateTime now = LocalDateTime.now();
        List<StaffEvaluation> submitted = sheet.rows(EvaluationStatus.SUBMITTED);
        for (StaffEvaluation eval : submitted) {
            eval.setStatus(EvaluationStatus.DRAFT);
            eval.setUpdatedAt(now);
        }
        staffEvaluationRepository.saveAll(submitted);
        logUnitAction("WITHDRAW_EVALUATION", unitId, evalYear, sheet);

        return getEvaluationSummaryByUnit(unitId, evalYear);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffEvaluationDTO> getEmployeeEvaluations(Integer employeeId) {
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem kết quả đánh giá thi đua của cán bộ này");
        }
        EmployeeProfile emp = employeeProfileRepository.findActiveById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ ID: " + employeeId));

        // Người xem kết quả của chính mình chỉ thấy kết quả đã được duyệt, không thấy đề xuất còn đang xét
        boolean ownResult = employeeId.equals(employeeAccess.employeeIdOf(employeeAccess.requireUser()));
        Map<Integer, String> unitNames = new HashMap<>();
        Map<Integer, String> userNames = new HashMap<>();

        return staffEvaluationRepository.findByEmployeeIdOrderByEvaluationYearDesc(employeeId).stream()
                .filter(eval -> !ownResult || eval.getStatus() == EvaluationStatus.APPROVED)
                .map(eval -> StaffEvaluationDTO.builder()
                        .evaluationId(eval.getEvaluationId())
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .fullName(emp.getBirthName())
                        .gender(emp.getGender())
                        .currentPosition(emp.getCurrentPosition())
                        .civilServiceRank(emp.getCivilServiceRank())
                        .highestQualification(emp.getHighestQualification())
                        .unitId(eval.getUnitId())
                        .unitName(unitName(eval.getUnitId(), unitNames))
                        .evaluationYear(eval.getEvaluationYear())
                        .classification(eval.getClassification())
                        .classificationLabel(getClassificationLabel(eval.getClassification()))
                        .note(eval.getNote())
                        .generalScore(eval.getGeneralScore())
                        .resultScore(eval.getResultScore())
                        .scored(evaluationRules.scored(eval.getEvaluationYear()))
                        .status(eval.getStatus())
                        .statusLabel(getStatusLabel(eval.getStatus()))
                        .evaluatedBy(eval.getEvaluatedBy())
                        .evaluatedByName(evaluatorName(eval.getEvaluatedBy(), userNames))
                        .evaluatedAt(eval.getEvaluatedAt())
                        .build())
                .toList();
    }
}
