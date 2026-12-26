package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.DataIssueDTO;
import com.vanthan.congvienchuc.dto.response.DataIssueDTO.Issue;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Tìm chỗ vô lý trong dữ liệu hồ sơ bằng quy tắc cố định. Chỉ đọc, không sửa hồ sơ nào. */
@Service
@RequiredArgsConstructor
public class DataCheckServiceImpl implements DataCheckService {

    private static final int MIN_WORKING_AGE = 18;
    private static final List<String> DEGREE_WORDS = List.of("đại học", "cử nhân", "kỹ sư", "bác sĩ", "thạc", "tiến sĩ");

    private final EmployeeProfileRepository employeeProfileRepository;
    private final WorkHistoryRepository workHistoryRepository;
    private final TrainingHistoryRepository trainingHistoryRepository;
    private final UnitRepository unitRepository;

    @Override
    @Transactional(readOnly = true)
    public List<DataIssueDTO> checkAll() {
        List<EmployeeProfile> employees = employeeProfileRepository.findAll().stream()
                .filter(e -> !e.isDeleted() && e.getProfileStatus() != ProfileStatus.INACTIVE)
                .toList();
        Map<Integer, List<WorkHistory>> works = workHistoryRepository.findAll().stream()
                .collect(Collectors.groupingBy(WorkHistory::getEmployeeId));
        Map<Integer, List<TrainingHistory>> trainings = trainingHistoryRepository.findAll().stream()
                .collect(Collectors.groupingBy(TrainingHistory::getEmployeeId));
        Map<Integer, String> units = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName));
        Map<String, Long> identityCounts = employees.stream()
                .filter(e -> !blank(e.getIdentityNumber()))
                .collect(Collectors.groupingBy(e -> e.getIdentityNumber().trim(), Collectors.counting()));
        LocalDate today = LocalDate.now();

        List<DataIssueDTO> result = new ArrayList<>();
        for (EmployeeProfile e : employees) {
            List<Issue> issues = check(e, works.getOrDefault(e.getEmployeeId(), List.of()),
                    trainings.getOrDefault(e.getEmployeeId(), List.of()), today);
            if (!blank(e.getIdentityNumber()) && identityCounts.get(e.getIdentityNumber().trim()) > 1) {
                issues.add(new Issue(true, "Số CCCD trùng với hồ sơ khác."));
            }
            if (!issues.isEmpty()) {
                result.add(new DataIssueDTO(e.getEmployeeId(), e.getEmployeeCode(), e.getBirthName(),
                        e.getUnitId() == null ? "" : units.getOrDefault(e.getUnitId(), ""), issues));
            }
        }
        // Hồ sơ có lỗi chắc chắn lên trước, rồi đến hồ sơ nhiều điểm nhất
        result.sort(Comparator
                .comparing((DataIssueDTO d) -> d.issues().stream().noneMatch(Issue::error))
                .thenComparing(d -> -d.issues().size())
                .thenComparing(d -> String.valueOf(d.employeeCode())));
        return result;
    }

    static List<Issue> check(EmployeeProfile e, List<WorkHistory> works, List<TrainingHistory> trainings, LocalDate today) {
        List<Issue> issues = new ArrayList<>();
        LocalDate birth = e.getDateOfBirth();
        if (birth == null) {
            error(issues, "Chưa có ngày sinh.");
        } else {
            if (under(birth, e.getRecruitmentDate())) error(issues, "Ngày tuyển dụng khi chưa đủ 18 tuổi.");
            if (under(birth, e.getPartyJoinDate())) error(issues, "Ngày vào Đảng khi chưa đủ 18 tuổi.");
            if (before(e.getIdentityIssueDate(), birth)) error(issues, "Ngày cấp CCCD trước ngày sinh.");
            if (e.getProfileStatus() == ProfileStatus.APPROVED
                    && !RetirementSchedule.of(birth, e.getGender()).retirementDate().isAfter(today)) {
                warn(issues, "Đã đến tuổi nghỉ hưu nhưng hồ sơ vẫn đang hoạt động.");
            }
        }

        LocalDate joined = e.getPartyJoinDate();
        LocalDate official = e.getOfficialPartyDate();
        if (official != null && joined == null) {
            error(issues, "Có ngày chính thức vào Đảng nhưng thiếu ngày vào Đảng.");
        } else if (before(official, joined)) {
            error(issues, "Ngày chính thức vào Đảng trước ngày vào Đảng.");
        } else if (official != null && official.isBefore(joined.plusMonths(12))) {
            warn(issues, "Thời gian dự bị Đảng chưa đủ 12 tháng.");
        }
        if (before(e.getMilitaryDischargeDate(), e.getMilitaryEnlistmentDate())) {
            error(issues, "Ngày xuất ngũ trước ngày nhập ngũ.");
        }

        if (trainings.stream().anyMatch(t -> before(t.getToDate(), t.getFromDate()))) {
            error(issues, "Quá trình đào tạo có ngày kết thúc trước ngày bắt đầu.");
        }
        checkWorkPeriods(issues, works);
        checkDegree(issues, e, trainings);
        return issues;
    }

    private static void checkWorkPeriods(List<Issue> issues, List<WorkHistory> works) {
        if (works.stream().anyMatch(w -> before(w.getToDate(), w.getFromDate()))) {
            error(issues, "Quá trình công tác có ngày kết thúc trước ngày bắt đầu.");
            return;
        }
        List<WorkHistory> ordered = works.stream()
                .filter(w -> w.getFromDate() != null)
                .sorted(Comparator.comparing(WorkHistory::getFromDate))
                .toList();
        LocalDate coveredUntil = null;
        boolean openEnded = false;
        boolean overlapped = false;
        for (WorkHistory w : ordered) {
            if (coveredUntil != null) {
                // Chồng nhau dưới một tháng thường là do chỉ nhớ tháng chuyển công tác
                if (!overlapped && w.getFromDate().plusMonths(1).isBefore(coveredUntil)) {
                    warn(issues, "Quá trình công tác có hai giai đoạn chồng thời gian (từ " + month(w.getFromDate()) + ").");
                    overlapped = true;
                } else if (!openEnded && w.getFromDate().isAfter(coveredUntil.plusMonths(12))) {
                    warn(issues, "Quá trình công tác bị trống từ " + month(coveredUntil) + " đến " + month(w.getFromDate()) + ".");
                }
            } else if (openEnded && !overlapped) {
                warn(issues, "Quá trình công tác có giai đoạn chưa ghi ngày kết thúc nhưng đã có giai đoạn sau.");
                overlapped = true;
            }
            if (w.getToDate() == null) {
                openEnded = true;
            } else if (coveredUntil == null || w.getToDate().isAfter(coveredUntil)) {
                coveredUntil = w.getToDate();
            }
        }
    }

    /** Giảng viên, chuyên viên phải có trình độ đại học trở lên. */
    private static void checkDegree(List<Issue> issues, EmployeeProfile e, List<TrainingHistory> trainings) {
        String rank = lower(e.getCivilServiceRank());
        if (!rank.contains("giảng viên") && !rank.contains("chuyên viên")) {
            return;
        }
        String qualifications = Stream.concat(
                        Stream.of(e.getEducationLevel(), e.getHighestQualification()),
                        trainings.stream().map(TrainingHistory::getCertificate))
                .map(DataCheckServiceImpl::lower)
                .collect(Collectors.joining(" "));
        if (DEGREE_WORDS.stream().noneMatch(qualifications::contains)) {
            warn(issues, "Ngạch " + e.getCivilServiceRank() + " nhưng hồ sơ chưa ghi trình độ đại học trở lên.");
        }
    }

    private static boolean under(LocalDate birth, LocalDate date) {
        return date != null && Period.between(birth, date).getYears() < MIN_WORKING_AGE;
    }

    private static boolean before(LocalDate date, LocalDate other) {
        return date != null && other != null && date.isBefore(other);
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    private static String lower(String value) {
        return value == null ? "" : value.toLowerCase();
    }

    private static String month(LocalDate date) {
        return String.format("%02d/%d", date.getMonthValue(), date.getYear());
    }

    private static void error(List<Issue> issues, String message) {
        issues.add(new Issue(true, message));
    }

    private static void warn(List<Issue> issues, String message) {
        issues.add(new Issue(false, message));
    }
}
