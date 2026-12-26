package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ReminderDTO;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Gom các việc đến hạn (nâng lương, hết hợp đồng, nghỉ hưu, hết nhiệm kỳ) vào một danh sách, gần hạn nhất đứng đầu. */
@Service
@RequiredArgsConstructor
public class ReminderServiceImpl implements ReminderService {

    static final int PAY_RISE_MONTHS = 6;
    static final int CONTRACT_DAYS = 90;
    static final int RETIREMENT_MONTHS = 12;
    /** Quá hạn lâu hơn mức này thường là do chưa nhập quyết định cũ, xem ở trang Bổ nhiệm. */
    static final int APPOINTMENT_OVERDUE_MONTHS = 12;

    private final SalaryHistoryService salaryHistoryService;
    private final ContractService contractService;
    private final HrManagerService hrManagerService;
    private final EmployeeAccess employeeAccess;
    private final AppointmentService appointmentService;

    @Override
    @Transactional(readOnly = true)
    public List<ReminderDTO> getReminders() {
        CustomUserDetails user = employeeAccess.requireUser();
        boolean wholeOrganization = employeeAccess.seesAll(user);
        Integer unitId = user.getUser().getUnitId();
        if (!wholeOrganization && unitId == null) {
            return List.of();
        }
        LocalDate today = LocalDate.now();
        List<ReminderDTO> reminders = new ArrayList<>();

        // Hai dịch vụ này đã tự giới hạn theo đơn vị của Trưởng đơn vị
        salaryHistoryService.getUpcomingPayRises(PAY_RISE_MONTHS).forEach(warning -> {
            if (warning.getNextPayRiseDate() == null) {
                return;
            }
            reminders.add(new ReminderDTO("PAY_RISE", warning.getEmployeeId(), warning.getEmployeeCode(),
                    warning.getFullName(), warning.getUnitName(),
                    warning.isAtMaxGrade() ? "Xét phụ cấp thâm niên vượt khung" : "Đến hạn nâng bậc lương",
                    warning.getNextPayRiseDate(), ChronoUnit.DAYS.between(today, warning.getNextPayRiseDate())));
        });

        contractService.getExpiringContractWarnings(null, CONTRACT_DAYS).forEach(warning -> {
            LocalDate expiration = warning.getExpirationDate();
            if (expiration == null || expiration.isAfter(today.plusDays(CONTRACT_DAYS))) {
                return;
            }
            reminders.add(new ReminderDTO("CONTRACT", warning.getEmployeeId(), warning.getEmployeeCode(),
                    warning.getBirthName(), warning.getUnitName(),
                    "Hợp đồng " + warning.getContractNumber() + " hết hạn",
                    expiration, ChronoUnit.DAYS.between(today, expiration)));
        });

        hrManagerService.getRetiringSoonEmployees().stream()
                .filter(person -> wholeOrganization || Objects.equals(person.getUnitId(), unitId))
                .filter(person -> !person.getRetirementDate().isAfter(today.plusMonths(RETIREMENT_MONTHS)))
                .forEach(person -> reminders.add(new ReminderDTO("RETIREMENT", person.getEmployeeId(),
                        person.getEmployeeCode(), person.getBirthName(), person.getUnitName(),
                        "Nghỉ hưu (" + person.getRetirementAgeLabel() + ")",
                        person.getRetirementDate(), ChronoUnit.DAYS.between(today, person.getRetirementDate()))));

        if (wholeOrganization) {
            appointmentService.list().stream()
                    .filter(a -> a.termEnd() != null
                            && !a.termEnd().isBefore(today.minusMonths(APPOINTMENT_OVERDUE_MONTHS))
                            && !a.termEnd().isAfter(today.plusMonths(AppointmentServiceImpl.WARNING_MONTHS)))
                    .forEach(a -> reminders.add(new ReminderDTO("APPOINTMENT", a.employeeId(), a.employeeCode(),
                            a.fullName(), a.unitName(), "Hết nhiệm kỳ " + a.position(), a.termEnd(),
                            ChronoUnit.DAYS.between(today, a.termEnd()))));
        }

        reminders.sort(Comparator.comparing(ReminderDTO::dueDate).thenComparing(ReminderDTO::employeeCode));
        return reminders;
    }
}
