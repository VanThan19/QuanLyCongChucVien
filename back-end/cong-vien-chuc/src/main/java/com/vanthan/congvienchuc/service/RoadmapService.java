package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.RoadmapDTO;
import com.vanthan.congvienchuc.dto.response.RoadmapDTO.Milestone;
import com.vanthan.congvienchuc.entity.Contract;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.ContractRepository;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lộ trình của tôi: mọi mốc đều tính bằng quy tắc của hệ thống, không dùng AI và không ghi gì vào hồ sơ. */
@Service
@RequiredArgsConstructor
public class RoadmapService {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final EmployeeAccess employeeAccess;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final SalaryHistoryService salaryHistoryService;
    private final ContractRepository contractRepository;
    private final DisciplineAndRewardRepository disciplineAndRewardRepository;
    private final PositionHistoryRepository positionHistoryRepository;

    /** Tình huống giả định để tính thử mốc nâng lương. */
    public enum Scenario {
        NONE, UNSATISFACTORY, REPRIMAND, WARNING, DEMOTION;

        int months(StaffCategory category) {
            return switch (this) {
                case NONE -> 0;
                case UNSATISFACTORY, WARNING -> 6;
                case REPRIMAND -> category == StaffCategory.CONG_CHUC ? 6 : 3;
                case DEMOTION -> 12;
            };
        }
    }

    @Transactional(readOnly = true)
    public RoadmapDTO ownRoadmap(Scenario scenario) {
        Integer employeeId = employeeAccess.employeeIdOf(employeeAccess.requireUser());
        EmployeeProfile employee = employeeId == null ? null
                : employeeProfileRepository.findActiveById(employeeId).orElse(null);
        if (employee == null) {
            throw new BadRequestException("Tài khoản này chưa gắn với hồ sơ cán bộ.");
        }
        return build(employee, scenario, LocalDate.now());
    }

    RoadmapDTO build(EmployeeProfile employee, Scenario scenario, LocalDate today) {
        List<Milestone> milestones = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        addPayRise(employee, scenario, today, milestones, missing);
        addContract(employee, today, milestones);
        addDiscipline(employee, today, milestones);
        addRetirement(employee, today, milestones, missing);
        addTermEnd(employee, today, milestones);
        milestones.sort(Comparator.comparing(Milestone::date));
        return new RoadmapDTO(milestones, missing);
    }

    private void addPayRise(EmployeeProfile employee, Scenario scenario, LocalDate today,
            List<Milestone> milestones, List<String> missing) {
        PayRiseForecast forecast = salaryHistoryService.forecastPayRise(employee);
        if (forecast == null) {
            missing.add("Chưa tính được ngày nâng lương vì hồ sơ chưa có quá trình lương hoặc ngày tuyển dụng.");
            return;
        }
        if (forecast.dismissed()) {
            return;
        }
        int extra = scenario.months(employee.getStaffCategory());
        LocalDate date = forecast.dueDate(extra);
        StringBuilder why = new StringBuilder("Giữ bậc từ " + forecast.gradeStart().format(DATE)
                + " + " + forecast.cycleYears() * 12 + " tháng (" + forecast.rankName() + ")");
        if (forecast.postponedMonths() > 0) {
            why.append(". ").append(forecast.postponementNote());
        }
        if (extra > 0) {
            why.append(". Cộng thêm ").append(extra).append(" tháng theo tình huống giả định");
        }
        milestones.add(new Milestone("SALARY", date, forecast.dueDate(0),
                forecast.atMaxGrade() ? "Xét phụ cấp thâm niên vượt khung" : "Đến hạn nâng bậc lương",
                why.append('.').toString(), !date.isAfter(today)));
    }

    private void addContract(EmployeeProfile employee, LocalDate today, List<Milestone> milestones) {
        contractRepository.findByEmployeeIdOrderByEffectiveDateDesc(employee.getEmployeeId()).stream()
                .filter(contract -> "ACTIVE".equalsIgnoreCase(contract.getStatus()))
                .findFirst()
                .filter(contract -> contract.getExpirationDate() != null)
                .ifPresent((Contract contract) -> milestones.add(new Milestone("CONTRACT", contract.getExpirationDate(),
                        contract.getExpirationDate(), "Hết hạn hợp đồng",
                        "Theo hợp đồng số " + contract.getContractNumber() + ".",
                        !contract.getExpirationDate().isAfter(today))));
    }

    private void addDiscipline(EmployeeProfile employee, LocalDate today, List<Milestone> milestones) {
        // Có quyết định kỷ luật mới thì quyết định cũ hết hiệu lực, nên chỉ xét quyết định mới nhất
        disciplineAndRewardRepository.findByEmployeeIdOrderByEffectiveDateDesc(employee.getEmployeeId()).stream()
                .filter(record -> "DISCIPLINE".equalsIgnoreCase(record.getRecordType()))
                .findFirst()
                .ifPresent((DisciplineAndReward record) -> {
                    LocalDate end = record.disciplineEnd();
                    if (!end.isBefore(today)) {
                        milestones.add(new Milestone("DISCIPLINE", end, end, "Hết hiệu lực kỷ luật",
                                record.getCategory() + " theo quyết định số " + record.getDecisionNumber()
                                        + ", hiệu lực từ " + record.getEffectiveDate().format(DATE) + ".", false));
                    }
                });
    }

    private void addTermEnd(EmployeeProfile employee, LocalDate today, List<Milestone> milestones) {
        if (!AppointmentService.isLeader(employee.getCurrentPosition())) {
            return;
        }
        LocalDate end = AppointmentService.termEnd(employee,
                positionHistoryRepository.findByEmployeeIdOrderByPositionHistoryIdAsc(employee.getEmployeeId()));
        if (end != null) {
            milestones.add(new Milestone("APPOINTMENT", end, end, "Hết nhiệm kỳ " + employee.getCurrentPosition(),
                    "Bổ nhiệm ngày " + employee.getAppointmentDate().format(DATE)
                            + ", mỗi nhiệm kỳ không quá " + AppointmentService.TERM_YEARS + " năm.",
                    end.isBefore(today)));
        }
    }

    private void addRetirement(EmployeeProfile employee, LocalDate today, List<Milestone> milestones,
            List<String> missing) {
        if (employee.getDateOfBirth() == null) {
            missing.add("Chưa tính được ngày nghỉ hưu vì hồ sơ chưa có ngày sinh.");
            return;
        }
        RetirementSchedule schedule = RetirementSchedule.of(employee.getDateOfBirth(), employee.getGender());
        milestones.add(new Milestone("RETIREMENT", schedule.retirementDate(), schedule.retirementDate(), "Nghỉ hưu",
                "Sinh ngày " + employee.getDateOfBirth().format(DATE) + ", nghỉ hưu khi đủ " + schedule.ageLabel()
                        + " (Nghị định 135/2020/NĐ-CP), tính từ ngày 01 tháng liền sau.",
                !schedule.retirementDate().isAfter(today)));
    }
}
