package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AppointmentDTO;
import com.vanthan.congvienchuc.dto.request.AppointmentDecisionRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nhiệm kỳ chức vụ quản lý. Mỗi lần bổ nhiệm 5 năm; hết nhiệm kỳ mà còn dưới 24 tháng đến tuổi nghỉ hưu thì
 * kéo dài đến tuổi nghỉ hưu thay vì bổ nhiệm lại (Điều 28 và Điều 35 Nghị định 259/2026/NĐ-CP, áp dụng cho viên chức).
 * Ngày hết nhiệm kỳ lấy từ dòng lịch sử chức vụ của lần bổ nhiệm hiện tại, chưa có thì tính đủ 5 năm.
 */
@Service
@RequiredArgsConstructor
public class AppointmentServiceImpl implements AppointmentService {

    static final int TERM_YEARS = 5;
    static final int WARNING_MONTHS = 6;
    private static final int EXTEND_MONTHS = 24;
    private static final String SECTION = "lịch sử chức vụ";
    private static final Pattern LEADER = Pattern.compile(
            "^(phó\\s+)?(trưởng|giám đốc|hiệu trưởng|chánh)\\b.*|^phó\\s+(khoa|phòng|viện)\\b.*",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);

    private final EmployeeProfileRepository employeeProfileRepository;
    private final PositionHistoryRepository positionHistoryRepository;
    private final UnitRepository unitRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    static boolean isLeader(String position) {
        return position != null && LEADER.matcher(position.trim()).matches();
    }

    /** Ngày hết nhiệm kỳ của lần bổ nhiệm hiện tại, null khi hồ sơ chưa ghi ngày bổ nhiệm. */
    static LocalDate termEnd(EmployeeProfile employee, List<PositionHistory> history) {
        LocalDate from = employee.getAppointmentDate();
        if (from == null) {
            return null;
        }
        return history.stream()
                .filter(row -> from.equals(row.getFromDate()) && row.getToDate() != null)
                .map(PositionHistory::getToDate)
                .max(Comparator.naturalOrder())
                .orElse(from.plusYears(TERM_YEARS));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AppointmentDTO> list() {
        Map<Integer, String> units = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName));
        Map<Integer, List<PositionHistory>> history = positionHistoryRepository.findAll().stream()
                .collect(Collectors.groupingBy(PositionHistory::getEmployeeId));
        LocalDate today = LocalDate.now();
        return employeeProfileRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.getProfileStatus() != ProfileStatus.INACTIVE)
                .filter(e -> isLeader(e.getCurrentPosition()))
                .map(e -> describe(e, history.getOrDefault(e.getEmployeeId(), List.of()),
                        e.getUnitId() == null ? "" : units.getOrDefault(e.getUnitId(), ""), today))
                .sorted(Comparator.comparing(AppointmentDTO::termEnd, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    static AppointmentDTO describe(EmployeeProfile e, List<PositionHistory> history, String unitName, LocalDate today) {
        LocalDate end = termEnd(e, history);
        LocalDate retirement = e.getDateOfBirth() == null ? null
                : RetirementSchedule.of(e.getDateOfBirth(), e.getGender()).retirementDate();
        String status = end == null ? "NO_DATE"
                : end.isBefore(today) ? "EXPIRED"
                : !end.isAfter(today.plusMonths(WARNING_MONTHS)) ? "DUE_SOON" : "ACTIVE";
        boolean suggestExtend = end != null && retirement != null && retirement.isAfter(end)
                && ChronoUnit.MONTHS.between(end, retirement) < EXTEND_MONTHS;
        return new AppointmentDTO(e.getEmployeeId(), e.getEmployeeCode(), e.getBirthName(), unitName,
                e.getCurrentPosition(), e.getAppointmentDate(), end, retirement, status, suggestExtend);
    }

    @Override
    @Transactional
    public void record(Integer employeeId, AppointmentDecisionRequest request) {
        EmployeeProfile employee = employeeProfileRepository.findActiveByIdForUpdate(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId));
        employeeAccess.requireOtherPerson(employeeId, "quyết định bổ nhiệm");
        validate(employee, request);

        // Đóng dòng chức vụ đang để ngỏ của lần bổ nhiệm trước
        positionHistoryRepository.findByEmployeeIdOrderByPositionHistoryIdAsc(employeeId).stream()
                .filter(row -> row.getToDate() == null && row.getFromDate() != null
                        && row.getFromDate().equals(employee.getAppointmentDate())
                        && row.getFromDate().isBefore(request.fromDate()))
                .forEach(row -> row.setToDate(request.fromDate().minusDays(1)));

        String unitName = employee.getUnitId() == null ? null
                : unitRepository.findById(employee.getUnitId()).map(Unit::getUnitName).orElse(null);
        positionHistoryRepository.save(PositionHistory.builder()
                .employeeId(employeeId)
                .positionTitle(request.position().trim())
                .unitName(unitName)
                .fromDate(request.fromDate())
                .toDate(request.toDate())
                .decisionNumber(request.decisionNumber().trim())
                .decisionDate(request.decisionDate())
                .notes(request.kind().label())
                .build());

        String before = AuditText.of(null, "", employee.getCurrentPosition(), "từ", employee.getAppointmentDate());
        employee.setCurrentPosition(request.position().trim());
        employee.setAppointmentDate(request.fromDate());
        profileEditTracker.sectionChanged(employeeId, SECTION, before,
                AuditText.of(null, "", request.kind().label(), "chức vụ", request.position(), "từ", request.fromDate(),
                        "đến", request.toDate(), "QĐ số", request.decisionNumber()));
    }

    private void validate(EmployeeProfile employee, AppointmentDecisionRequest request) {
        if (!isLeader(request.position())) {
            throw new BadRequestException("Chức vụ phải là chức vụ quản lý, ví dụ Trưởng khoa, Phó Trưởng bộ môn.");
        }
        if (!request.toDate().isAfter(request.fromDate())) {
            throw new BadRequestException("Ngày hết nhiệm kỳ phải sau ngày bắt đầu.");
        }
        if (request.toDate().isAfter(request.fromDate().plusYears(TERM_YEARS))) {
            throw new BadRequestException("Mỗi lần bổ nhiệm không quá " + TERM_YEARS + " năm.");
        }
        if (employee.getAppointmentDate() != null && !request.fromDate().isAfter(employee.getAppointmentDate())) {
            throw new BadRequestException("Ngày bắt đầu phải sau lần bổ nhiệm đang ghi trong hồ sơ.");
        }
        if (request.kind() == AppointmentDecisionRequest.Kind.EXTEND && employee.getDateOfBirth() != null
                && request.toDate().isAfter(RetirementSchedule.of(employee.getDateOfBirth(), employee.getGender())
                        .retirementDate())) {
            throw new BadRequestException("Chỉ kéo dài được đến thời điểm nghỉ hưu.");
        }
    }
}
