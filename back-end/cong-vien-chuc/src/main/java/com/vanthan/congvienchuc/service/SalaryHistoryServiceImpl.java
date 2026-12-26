package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.PayRiseWarningDTO;
import com.vanthan.congvienchuc.dto.response.SalaryHistoryDTO;
import com.vanthan.congvienchuc.dto.request.SaveSalaryHistoryRequest;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.entity.SalaryHistory;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.SalaryHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SalaryHistoryServiceImpl implements SalaryHistoryService {

    private final SalaryHistoryRepository salaryHistoryRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final DisciplineAndRewardRepository disciplineAndRewardRepository;
    private final StaffEvaluationRepository staffEvaluationRepository;
    private final EmployeeAccess employeeAccess;
    private final AuditLogService auditLogService;

    private static final String RECORD_NAME = "quá trình lương";

    private record RankSpec(String rankName, int cycleYears, int maxGrade, BigDecimal baseCoeff, BigDecimal stepCoeff) {}

    private static final BigDecimal TYPE_B_BASE = new BigDecimal("1.86");
    private static final BigDecimal TYPE_B_STEP = new BigDecimal("0.20");
    private static final BigDecimal TYPE_B_TOP = new BigDecimal("4.06");

    /**
     * Ngạch cán sự xếp lương loại A0: 10 bậc từ 2,10 đến 4,89, 36 tháng một bậc (Bảng 2 Nghị định 204/2004/NĐ-CP,
     * Thông tư 32/2026/TT-BNV). Người còn hưởng hệ số loại B thì nâng bậc tiếp trên bảng loại B cho tới khi
     * có quyết định chuyển xếp lương, vì hai bảng không chung hệ số nào.
     */
    private RankSpec officerSpec(BigDecimal coefficient) {
        boolean paidAsTypeB = coefficient != null
                && coefficient.compareTo(TYPE_B_BASE) >= 0 && coefficient.compareTo(TYPE_B_TOP) <= 0
                && coefficient.subtract(TYPE_B_BASE).remainder(TYPE_B_STEP).signum() == 0;
        return paidAsTypeB
                ? new RankSpec("Cán sự (đang hưởng lương loại B)", 2, 12, TYPE_B_BASE, TYPE_B_STEP)
                : new RankSpec("Cán sự (Loại A0)", 3, 10, new BigDecimal("2.10"), new BigDecimal("0.31"));
    }

    private RankSpec resolveRankSpec(String rankCode, String civilServiceRank, BigDecimal coefficient) {
        String code = rankCode != null ? rankCode.trim().toUpperCase() : "";
        String rank = civilServiceRank != null ? civilServiceRank.trim().toLowerCase() : "";

        // 1. Ưu tiên khớp theo mã ngạch chính thức (chính xác nhất theo NĐ 204/2004/NĐ-CP)
        if (code.contains("01.01") || code.contains("01.001") || code.contains("CVCC")) {
            String name = code.contains("01.001") || code.contains("CVCC")
                    ? "Chuyên viên cao cấp (Hạng I)"
                    : "Giảng viên cao cấp (Hạng I)";
            return new RankSpec(name, 3, 6, new BigDecimal("6.20"), new BigDecimal("0.36"));
        }
        if (code.contains("01.02") || code.contains("01.002") || code.contains("CVC")) {
            String name = code.contains("01.002") || code.contains("CVC")
                    ? "Chuyên viên chính (Hạng II)"
                    : "Giảng viên chính (Hạng II)";
            return new RankSpec(name, 3, 8, new BigDecimal("4.40"), new BigDecimal("0.34"));
        }
        if (code.contains("01.03")) {
            return new RankSpec("Giảng viên (Hạng III)", 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
        }
        if (code.contains("01.003")) {
            return new RankSpec("Chuyên viên", 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
        }
        if (code.contains("01.004") || code.contains("01.04")) {
            return officerSpec(coefficient);
        }
        if (code.contains("01.005") || code.contains("01.05")) {
            return new RankSpec("Nhân viên (Loại B)", 2, 12, TYPE_B_BASE, TYPE_B_STEP);
        }

        // 2. Dự phòng suy luận theo tên ngạch (kiểm tra Hạng III -> II -> I để tránh substring "hạng ii" khớp nhầm "hạng iii")
        // Cán sự xét trước để "cán sự hành chính" không khớp nhầm với các ngạch "chính"
        if (rank.contains("cán sự")) {
            return officerSpec(coefficient);
        }
        if (rank.contains("cao cấp") || rank.matches(".*\\bhạng\\s*i\\b.*")) {
            String name = rank.contains("chuyên viên") ? "Chuyên viên cao cấp (Hạng I)" : "Giảng viên cao cấp (Hạng I)";
            return new RankSpec(name, 3, 6, new BigDecimal("6.20"), new BigDecimal("0.36"));
        }
        if (rank.contains("hạng iii") || rank.contains("giảng viên")) {
            if (rank.contains("chính") || (rank.contains("hạng ii") && !rank.contains("hạng iii"))) {
                return new RankSpec("Giảng viên chính (Hạng II)", 3, 8, new BigDecimal("4.40"), new BigDecimal("0.34"));
            }
            return new RankSpec("Giảng viên (Hạng III)", 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
        }
        if (rank.contains("chính") || rank.contains("hạng ii")) {
            String name = rank.contains("chuyên viên") ? "Chuyên viên chính (Hạng II)" : "Giảng viên chính (Hạng II)";
            return new RankSpec(name, 3, 8, new BigDecimal("4.40"), new BigDecimal("0.34"));
        }
        if (rank.contains("trung cấp")) {
            return new RankSpec("Trung cấp / Kỹ thuật viên (Hạng IV)", 2, 12, TYPE_B_BASE, TYPE_B_STEP);
        }
        if (rank.contains("nhân viên") || rank.contains("phục vụ")) {
            return new RankSpec("Nhân viên / Phục vụ (Loại B-C)", 2, 12, new BigDecimal("1.65"), new BigDecimal("0.18"));
        }
        if (rank.contains("chuyên viên")) {
            return new RankSpec("Chuyên viên", 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
        }
        if (!code.isBlank()) {
            String fallbackName = !rank.isBlank() ? civilServiceRank.trim() : "Ngạch " + rankCode.trim();
            return new RankSpec(fallbackName, 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
        }
        return new RankSpec(!rank.isBlank() ? civilServiceRank.trim() : "Chưa xếp ngạch", 3, 9, new BigDecimal("2.34"), new BigDecimal("0.33"));
    }

    /**
     * Thời gian kéo dài nâng bậc lương do kỷ luật hoặc không hoàn thành nhiệm vụ,
     * buộc thôi việc thì không còn xét nâng lương.
     */
    private record Postponement(int months, String note, boolean dismissed, boolean disciplined) {}

    private static final int UNSATISFACTORY_MONTHS = 6;

    /**
     * Kỷ luật trong thời gian giữ bậc hiện hưởng kéo dài kỳ nâng lương, kể cả khi quyết định kỷ luật đã hết hạn
     * (khoản 5 Điều 1 Thông tư 03/2021/TT-BNV). Nhiều quyết định thì cộng dồn.
     */
    private Postponement postponementSince(EmployeeProfile emp, LocalDate gradeStart) {
        List<DisciplineAndReward> disciplines = disciplineAndRewardRepository
                .findByEmployeeIdOrderByEffectiveDateDesc(emp.getEmployeeId()).stream()
                .filter(record -> "DISCIPLINE".equalsIgnoreCase(record.getRecordType()))
                .filter(record -> !record.getEffectiveDate().isBefore(gradeStart))
                .toList();
        if (disciplines.stream().anyMatch(record -> categoryOf(record).contains("buộc thôi việc"))) {
            return new Postponement(0, null, true, true);
        }
        int months = disciplines.stream().mapToInt(record -> postponedMonths(record, emp.getStaffCategory())).sum();
        List<Integer> failedYears = unsatisfactoryYears(emp, gradeStart, disciplines);
        int failedMonths = failedYears.size() * UNSATISFACTORY_MONTHS;
        if (months + failedMonths == 0) {
            return new Postponement(0, null, false, false);
        }
        String decisions = disciplines.stream()
                .filter(record -> postponedMonths(record, emp.getStaffCategory()) > 0)
                .map(record -> record.getCategory() + " (QĐ số " + record.getDecisionNumber() + ")")
                .collect(Collectors.joining(", "));
        // Chỉ khiển trách là hai nhóm có mức khác nhau
        String unclassified = emp.getStaffCategory() == null && disciplines.stream().anyMatch(this::isReprimand)
                ? ". Hồ sơ chưa ghi là công chức hay viên chức, đang tính theo mức viên chức" : "";
        List<String> reasons = new ArrayList<>();
        if (months > 0) {
            reasons.add("kỷ luật " + decisions + unclassified);
        }
        if (failedMonths > 0) {
            reasons.add("không hoàn thành nhiệm vụ năm "
                    + failedYears.stream().map(String::valueOf).collect(Collectors.joining(", ")));
        }
        return new Postponement(months + failedMonths,
                "Kéo dài " + (months + failedMonths) + " tháng do " + String.join(" và ", reasons), false, months > 0);
    }

    /**
     * Các năm đã được duyệt Không hoàn thành nhiệm vụ trong thời gian giữ bậc, mỗi năm kéo dài 6 tháng.
     * Năm có quyết định kỷ luật thì coi là cùng một hành vi vi phạm nên chỉ tính theo hình thức kỷ luật
     * (điểm đ khoản 5 Điều 1 Thông tư 03/2021/TT-BNV).
     */
    private List<Integer> unsatisfactoryYears(EmployeeProfile emp, LocalDate gradeStart, List<DisciplineAndReward> disciplines) {
        return staffEvaluationRepository.findByEmployeeIdOrderByEvaluationYearDesc(emp.getEmployeeId()).stream()
                .filter(eval -> eval.getStatus() == EvaluationStatus.APPROVED
                        && eval.getClassification() == EvaluationClassification.UNSATISFACTORY)
                .map(StaffEvaluation::getEvaluationYear)
                .filter(year -> year >= gradeStart.getYear())
                .filter(year -> disciplines.stream().noneMatch(record -> record.getEffectiveDate().getYear() == year
                        || (record.getDecisionDate() != null && record.getDecisionDate().getYear() == year)))
                .sorted()
                .toList();
    }

    /** Khiển trách: công chức 6 tháng, viên chức 3 tháng. Các hình thức khác hai nhóm như nhau. */
    private int postponedMonths(DisciplineAndReward record, StaffCategory staffCategory) {
        String category = categoryOf(record);
        if (isReprimand(record)) return staffCategory == StaffCategory.CONG_CHUC ? 6 : 3;
        if (category.contains("cảnh cáo") || category.contains("canh cao")) return 6;
        if (category.contains("giáng chức") || category.contains("cách chức") || category.contains("cach chuc")) return 12;
        return 0;
    }

    private boolean isReprimand(DisciplineAndReward record) {
        return categoryOf(record).contains("khiển trách") || categoryOf(record).contains("khien trach");
    }

    private String categoryOf(DisciplineAndReward record) {
        return record.getCategory() == null ? "" : record.getCategory().trim().toLowerCase();
    }

    @Override
    @Transactional(readOnly = true)
    public PayRiseForecast forecastPayRise(EmployeeProfile emp) {
        List<SalaryHistory> histories = salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(emp.getEmployeeId());
        SalaryHistory latest = histories.isEmpty() ? null : histories.get(0);
        String rankCode = latest != null && latest.getRankCode() != null && !latest.getRankCode().isBlank()
                ? latest.getRankCode() : emp.getRankCode();
        RankSpec spec = resolveRankSpec(rankCode, emp.getCivilServiceRank(),
                latest != null ? latest.getCoefficient() : null);
        // Chưa có lịch sử lương thì ước tính như danh sách đến hạn: từ ngày bổ nhiệm ngạch hoặc ngày tuyển dụng
        LocalDate gradeStart = latest != null ? gradeStartDate(latest, histories)
                : emp.getRankAppointmentDate() != null ? emp.getRankAppointmentDate() : emp.getRecruitmentDate();
        if (gradeStart == null) {
            return null;
        }
        String digits = latest == null || latest.getGrade() == null ? "" : latest.getGrade().replaceAll("[^0-9]", "");
        boolean atMaxGrade = !digits.isEmpty() && Integer.parseInt(digits) >= spec.maxGrade();
        Postponement postponement = postponementSince(emp, gradeStart);
        return new PayRiseForecast(gradeStart, spec.rankName(), spec.cycleYears(), atMaxGrade,
                postponement.months(), postponement.note(), postponement.dismissed());
    }

    /**
     * Ngày bắt đầu hưởng bậc lương của một mốc. Mốc chỉ ghi thêm phụ cấp hoặc cập nhật lại mức đang hưởng
     * vẫn cùng ngạch, cùng bậc nên không làm thời gian giữ bậc tính lại từ đầu.
     *
     * @param newestFirst toàn bộ quá trình lương của cán bộ, mới nhất trước
     */
    private LocalDate gradeStartDate(SalaryHistory row, List<SalaryHistory> newestFirst) {
        SalaryHistory start = row;
        for (SalaryHistory older : newestFirst) {
            if (start.getMonthYear() == null || isOverGrade(start)) break;
            if (isSameRow(older, row) || older.getMonthYear() == null || older.getMonthYear().isAfter(start.getMonthYear())) {
                continue;
            }
            if (!isSameGrade(start, older)) break;
            start = older;
        }
        return start.getMonthYear();
    }

    private boolean isSameRow(SalaryHistory a, SalaryHistory b) {
        return a == b || (a.getSalaryHistoryId() != null && a.getSalaryHistoryId().equals(b.getSalaryHistoryId()));
    }

    /** Quyết định hưởng phụ cấp thâm niên vượt khung giữ nguyên bậc cuối nhưng mở một kỳ tính mới. */
    private boolean isOverGrade(SalaryHistory row) {
        String text = (row.getGrade() + " " + row.getNotes()).toLowerCase();
        return text.contains("vượt khung");
    }

    private boolean isSameGrade(SalaryHistory a, SalaryHistory b) {
        String rankA = normalize(a.getRankCode());
        String rankB = normalize(b.getRankCode());
        boolean sameRank = rankA.isEmpty() || rankB.isEmpty() || rankA.equals(rankB);
        return sameRank && Objects.equals(gradeKey(a.getGrade()), gradeKey(b.getGrade()));
    }

    /** "Bậc 3", "bậc 3" và "3" là cùng một bậc. */
    private String gradeKey(String grade) {
        String digits = grade == null ? "" : grade.replaceAll("[^0-9]", "");
        return digits.isEmpty() ? normalize(grade) : digits;
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase();
    }

    private SalaryHistoryDTO toDTO(SalaryHistory entity, EmployeeProfile emp) {
        return toDTO(entity, emp, salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(emp.getEmployeeId()));
    }

    private SalaryHistoryDTO toDTO(SalaryHistory entity, EmployeeProfile emp, List<SalaryHistory> newestFirst) {
        RankSpec spec = resolveRankSpec(entity.getRankCode(), emp.getCivilServiceRank(), entity.getCoefficient());
        LocalDate gradeStart = gradeStartDate(entity, newestFirst);
        LocalDate nextRise = gradeStart != null ? gradeStart.plusYears(spec.cycleYears()) : null;
        // Chỉ bậc đang hưởng mới bị kéo dài, các bậc cũ đã nâng xong
        if (nextRise != null && !newestFirst.isEmpty()
                && gradeStart.equals(gradeStartDate(newestFirst.get(0), newestFirst))) {
            Postponement postponement = postponementSince(emp, gradeStart);
            nextRise = postponement.dismissed() ? null : nextRise.plusMonths(postponement.months());
        }
        Long daysRemaining = null;
        String statusLabel = "Đang hưởng";

        if (nextRise != null) {
            daysRemaining = ChronoUnit.DAYS.between(LocalDate.now(), nextRise);
            if (daysRemaining <= 0) {
                statusLabel = "Đã đến hạn nâng bậc";
            } else if (daysRemaining <= 90) {
                statusLabel = "Sắp đến hạn (" + daysRemaining + " ngày)";
            }
        }

        return SalaryHistoryDTO.builder()
                .salaryHistoryId(entity.getSalaryHistoryId())
                .employeeId(entity.getEmployeeId())
                .employeeName(emp.getBirthName())
                .employeeCode(emp.getEmployeeCode())
                .monthYear(entity.getMonthYear())
                .rankCode(entity.getRankCode())
                .rankName(spec.rankName())
                .grade(entity.getGrade())
                .coefficient(entity.getCoefficient())
                .allowanceCoefficient(entity.getAllowanceCoefficient())
                .decisionNumber(entity.getDecisionNumber())
                .decisionDate(entity.getDecisionDate())
                .notes(entity.getNotes())
                .nextPayRiseDate(nextRise)
                .cycleYears(spec.cycleYears())
                .daysRemaining(daysRemaining)
                .statusLabel(statusLabel)
                .createdAt(entity.getCreatedAt())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalaryHistoryDTO> getSalaryHistoriesByEmployeeId(Integer employeeId) {
        EmployeeProfile emp = employeeProfileRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin cán bộ"));

        List<SalaryHistory> list = salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(employeeId);
        return list.stream()
                .map(item -> toDTO(item, emp, list))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public SalaryHistoryDTO saveSalaryHistory(SaveSalaryHistoryRequest request) {
        EmployeeProfile emp = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin cán bộ"));

        employeeAccess.requireOtherPerson(emp.getEmployeeId(), RECORD_NAME);
        LocalDate effectiveMonth = request.getMonthYear() != null ? request.getMonthYear().withDayOfMonth(1) : LocalDate.now().withDayOfMonth(1);
        SalaryHistory entity = SalaryHistory.builder()
                .employeeId(request.getEmployeeId())
                .monthYear(effectiveMonth)
                .rankCode(request.getRankCode() != null ? request.getRankCode().trim() : emp.getRankCode())
                .grade(request.getGrade() != null ? request.getGrade().trim() : "Bậc 1")
                .coefficient(request.getCoefficient())
                .allowanceCoefficient(request.getAllowanceCoefficient())
                .decisionNumber(request.getDecisionNumber() != null ? request.getDecisionNumber().trim() : "")
                .decisionDate(request.getDecisionDate())
                .notes(request.getNotes() != null ? request.getNotes().trim() : "")
                .build();

        SalaryHistory saved = salaryHistoryRepository.save(entity);
        writeAudit("CREATE", saved, null, describe(saved, emp));
        if (isLatest(saved)) {
            syncRankToProfile(emp);
        }
        return toDTO(saved, emp);
    }

    @Override
    @Transactional
    public SalaryHistoryDTO updateSalaryHistory(Integer id, SaveSalaryHistoryRequest request) {
        SalaryHistory entity = salaryHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi lương"));

        EmployeeProfile emp = employeeProfileRepository.findById(entity.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ"));

        employeeAccess.requireOtherPerson(emp.getEmployeeId(), RECORD_NAME);
        String before = describe(entity, emp);
        if (request.getMonthYear() != null) {
            entity.setMonthYear(request.getMonthYear().withDayOfMonth(1));
        }
        if (request.getRankCode() != null) entity.setRankCode(request.getRankCode().trim());
        if (request.getGrade() != null) entity.setGrade(request.getGrade().trim());
        entity.setCoefficient(request.getCoefficient());
        entity.setAllowanceCoefficient(request.getAllowanceCoefficient());
        entity.setDecisionNumber(request.getDecisionNumber() != null ? request.getDecisionNumber().trim() : "");
        entity.setDecisionDate(request.getDecisionDate());
        entity.setNotes(request.getNotes() != null ? request.getNotes().trim() : "");

        SalaryHistory saved = salaryHistoryRepository.save(entity);
        writeAudit("UPDATE", saved, before, describe(saved, emp));
        if (isLatest(saved)) {
            syncRankToProfile(emp);
        }
        return toDTO(saved, emp);
    }

    @Override
    @Transactional
    public void deleteSalaryHistory(Integer id) {
        SalaryHistory entity = salaryHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi lương để xóa"));
        employeeAccess.requireOtherPerson(entity.getEmployeeId(), RECORD_NAME);
        EmployeeProfile emp = employeeProfileRepository.findById(entity.getEmployeeId()).orElse(null);
        String before = describe(entity, emp);
        boolean wasLatest = isLatest(entity);
        salaryHistoryRepository.delete(entity);
        writeAudit("DELETE", entity, before, null);
        if (wasLatest && emp != null) {
            syncRankToProfile(emp);
        }
    }

    private boolean isLatest(SalaryHistory record) {
        List<SalaryHistory> newestFirst = salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(record.getEmployeeId());
        return !newestFirst.isEmpty() && isSameRow(newestFirst.get(0), record);
    }

    /**
     * Mẫu 2C in ngạch theo hồ sơ, còn bậc và hệ số theo mốc lương mới nhất. Mốc mới nhất đổi ngạch
     * thì ngạch trên hồ sơ phải đổi theo, nếu không bản in ghi ngạch cũ cạnh hệ số của ngạch mới.
     */
    private void syncRankToProfile(EmployeeProfile emp) {
        List<SalaryHistory> newestFirst = salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(emp.getEmployeeId());
        if (newestFirst.isEmpty()) return;
        SalaryHistory latest = newestFirst.get(0);
        String rankCode = normalize(latest.getRankCode());
        if (rankCode.isEmpty() || rankCode.equals(normalize(emp.getRankCode()))) return;

        LocalDate rankSince = latest.getMonthYear();
        for (SalaryHistory row : newestFirst) {
            if (!rankCode.equals(normalize(row.getRankCode()))) break;
            rankSince = row.getMonthYear();
        }
        String before = describeRank(emp);
        emp.setRankCode(latest.getRankCode().trim());
        emp.setCivilServiceRank(rankTitle(latest));
        emp.setRankAppointmentDate(rankSince);
        employeeProfileRepository.save(emp);
        auditLogService.logByCurrentUser("UPDATE", "EmployeeProfile", String.valueOf(emp.getEmployeeId()),
                before, describeRank(emp) + " (theo mốc lương mới nhất)");
    }

    /** Tên ngạch để ghi vào hồ sơ, bỏ phần chú thích về bảng lương. */
    private String rankTitle(SalaryHistory record) {
        return resolveRankSpec(record.getRankCode(), null, record.getCoefficient()).rankName()
                .replaceAll("\\s*\\((Loại|đang hưởng)[^)]*\\)", "");
    }

    private String describeRank(EmployeeProfile emp) {
        return AuditText.of(emp, "ngạch", emp.getCivilServiceRank(), "mã ngạch", emp.getRankCode(),
                "bổ nhiệm ngạch từ", emp.getRankAppointmentDate());
    }

    private void writeAudit(String action, SalaryHistory record, String before, String after) {
        auditLogService.logByCurrentUser(action, "SalaryHistory", String.valueOf(record.getSalaryHistoryId()), before, after);
    }

    private String describe(SalaryHistory record, EmployeeProfile emp) {
        return AuditText.of(emp, "ngạch", record.getRankCode(), "", record.getGrade(), "hệ số", record.getCoefficient(),
                "phụ cấp", record.getAllowanceCoefficient(), "hưởng từ", record.getMonthYear(), "QĐ số", record.getDecisionNumber());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PayRiseWarningDTO> getUpcomingPayRises(Integer withinMonths) {
        int monthsThreshold = (withinMonths != null && withinMonths > 0) ? withinMonths : 6;
        LocalDate cutoffDate = LocalDate.now().plusMonths(monthsThreshold);

        List<Unit> units = unitRepository.findAll();
        Map<Integer, String> unitMap = units.stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));

        CustomUserDetails currentUser = employeeAccess.currentUserOrNull();
        Integer unitFilter = null;
        if (currentUser != null && !employeeAccess.isStaff(currentUser)
                && currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            unitFilter = currentUser.getUser().getUnitId();
            if (unitFilter == null) {
                return List.of();
            }
        }

        List<EmployeeProfile> employees = unitFilter != null
                ? employeeProfileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unitFilter)
                : employeeProfileRepository.findAll();
        List<PayRiseWarningDTO> warnings = new ArrayList<>();

        for (EmployeeProfile emp : employees) {
            if (emp.isDeleted()) continue;

            List<SalaryHistory> histories = salaryHistoryRepository.findByEmployeeIdOrderByMonthYearDesc(emp.getEmployeeId());
            SalaryHistory latest = histories.isEmpty() ? null : histories.get(0);
            String effectiveRankCode = latest != null && latest.getRankCode() != null && !latest.getRankCode().isBlank()
                    ? latest.getRankCode() : emp.getRankCode();
            RankSpec spec = resolveRankSpec(effectiveRankCode, emp.getCivilServiceRank(),
                    latest != null ? latest.getCoefficient() : null);

            LocalDate gradeStart;
            if (latest != null) {
                gradeStart = gradeStartDate(latest, histories);
            } else {
                // Nếu chưa có lịch sử lương chi tiết, ước tính từ ngày bổ nhiệm ngạch hoặc ngày tuyển dụng
                gradeStart = emp.getRankAppointmentDate() != null ? emp.getRankAppointmentDate() : emp.getRecruitmentDate();
            }
            if (gradeStart == null) continue;

            Postponement postponement = postponementSince(emp, gradeStart);
            if (postponement.dismissed()) continue;

            LocalDate nextRise = gradeStart.plusYears(spec.cycleYears()).plusMonths(postponement.months());
            if (nextRise.isBefore(cutoffDate)) {
                warnings.add(buildWarning(emp, unitMap, effectiveRankCode, spec,
                        latest != null ? latest.getGrade() : "Bậc 1",
                        latest != null ? latest.getCoefficient() : spec.baseCoeff(),
                        latest != null ? latest.getAllowanceCoefficient() : null,
                        gradeStart, nextRise, ChronoUnit.DAYS.between(LocalDate.now(), nextRise), postponement));
            }
        }

        // Sắp xếp người đến hạn nhất lên trước
        warnings.sort((a, b) -> a.getDaysRemaining().compareTo(b.getDaysRemaining()));
        return warnings;
    }

    private PayRiseWarningDTO buildWarning(EmployeeProfile emp, Map<Integer, String> unitMap,
                                          String effectiveRankCode, RankSpec spec,
                                          String grade, BigDecimal coeff, BigDecimal allowanceCoeff, LocalDate effectiveDate,
                                          LocalDate nextRise, long daysLeft, Postponement postponement) {
        String status;
        String label;

        // Xác định bậc hiện tại và kiểm tra kịch khung bậc ngạch
        int currentGradeNum = 1;
        if (grade != null) {
            String numStr = grade.replaceAll("[^0-9]", "");
            if (!numStr.isEmpty()) {
                try {
                    currentGradeNum = Integer.parseInt(numStr);
                } catch (Exception ignored) {}
            }
        }

        boolean atMaxGrade = currentGradeNum >= spec.maxGrade();
        BigDecimal resolvedCurrentCoeff = coeff != null ? coeff : spec.baseCoeff();
        String nextGrade;
        BigDecimal nextCoeff;
        if (atMaxGrade) {
            nextGrade = (grade != null ? grade : "Bậc " + currentGradeNum) + " (Vượt khung)";
            nextCoeff = resolvedCurrentCoeff;
        } else {
            nextGrade = "Bậc " + (currentGradeNum + 1);
            nextCoeff = resolvedCurrentCoeff.add(spec.stepCoeff()).setScale(2, RoundingMode.HALF_UP);
        }

        if (daysLeft <= 0) {
            status = "DUE_NOW";
            label = (atMaxGrade ? "ĐẾN HẠN VƯỢT KHUNG (" : "ĐÃ ĐẾN HẠN (") + Math.abs(daysLeft) + " ngày trước)";
        } else if (daysLeft <= 30) {
            status = "UPCOMING_30";
            label = "Còn " + daysLeft + " ngày (Trong tháng này)";
        } else if (daysLeft <= 90) {
            status = "UPCOMING_90";
            label = "Còn " + daysLeft + " ngày (Quý này)";
        } else {
            status = "NORMAL";
            label = "Còn " + (daysLeft / 30) + " tháng";
        }

        return PayRiseWarningDTO.builder()
                .employeeId(emp.getEmployeeId())
                .employeeCode(emp.getEmployeeCode())
                .fullName(emp.getBirthName())
                .gender(emp.getGender() != null ? emp.getGender() : "Nam")
                .unitId(emp.getUnitId())
                .unitName(emp.getUnitId() != null ? unitMap.getOrDefault(emp.getUnitId(), "Chưa rõ") : "Chưa rõ")
                .currentPosition(emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "Cán bộ")
                .staffCategory(emp.getStaffCategory())
                .rankCode(effectiveRankCode)
                .rankName(spec.rankName())
                .cycleYears(spec.cycleYears())
                .maxGrade(spec.maxGrade())
                .atMaxGrade(atMaxGrade)
                .currentGrade(grade != null ? grade : "Bậc 1")
                .currentCoefficient(resolvedCurrentCoeff)
                .allowanceCoefficient(allowanceCoeff)
                .currentEffectiveDate(effectiveDate)
                .nextPayRiseDate(nextRise)
                .daysRemaining(daysLeft)
                .warningStatus(status)
                .warningLabel(label)
                .suggestedNextGrade(nextGrade)
                .suggestedNextCoeff(nextCoeff)
                .hasActiveDiscipline(postponement.disciplined())
                .disciplineNote(postponement.note())
                .postponedMonths(postponement.months() > 0 ? postponement.months() : null)
                .build();
    }
}
