package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

/**
 * Tuổi và thời điểm nghỉ hưu trong điều kiện lao động bình thường.
 * Tuổi tăng dần theo Điều 4 và Phụ lục I Nghị định 135/2020/NĐ-CP: từ năm 2021 mỗi năm nam thêm 3 tháng đến đủ
 * 62 tuổi (2028), nữ thêm 4 tháng đến đủ 60 tuổi (2035). Thời điểm nghỉ hưu là ngày 01 của tháng liền sau tháng
 * đủ tuổi (Điều 54 Nghị định 259/2026/NĐ-CP).
 */
record RetirementSchedule(int ageMonths, LocalDate retirementDate) {

    private static final int BASE_YEAR = 2020;
    private static final int WARNING_YEARS = 3;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    static RetirementSchedule of(LocalDate dateOfBirth, String gender) {
        boolean female = gender != null && "nữ".equalsIgnoreCase(gender.trim());
        int age = (female ? 55 : 60) * 12;
        int maxAge = (female ? 60 : 62) * 12;
        int step = female ? 4 : 3;

        // Mỗi năm có một mức tuổi riêng, người đủ mức của năm nào thì nghỉ theo mức của năm đó
        YearMonth reached = YearMonth.from(dateOfBirth).plusMonths(age);
        for (int year = BASE_YEAR; reached.getYear() > year && age < maxAge; year++) {
            age += step;
            reached = reached.plusMonths(step);
        }
        return new RetirementSchedule(age, reached.plusMonths(1).atDay(1));
    }

    /** Lịch nghỉ hưu của cán bộ còn không quá 3 năm công tác hoặc đã quá tuổi mà hồ sơ vẫn đang hoạt động. */
    static Optional<RetirementSchedule> dueSoon(EmployeeProfile employee, LocalDate today) {
        if (employee.isDeleted() || employee.getProfileStatus() == ProfileStatus.INACTIVE
                || employee.getDateOfBirth() == null) {
            return Optional.empty();
        }
        return Optional.of(of(employee.getDateOfBirth(), employee.getGender()))
                .filter(schedule -> !schedule.retirementDate().isAfter(today.plusYears(WARNING_YEARS)));
    }

    /** 0 là đã đến thời điểm nghỉ hưu, 1 là trong vòng 1 năm tới, 2 là trong vòng 2 năm tới. */
    int yearsLeft(LocalDate today) {
        int years = 0;
        while (retirementDate.isAfter(today.plusYears(years))) {
            years++;
        }
        return years;
    }

    String ageLabel() {
        int months = ageMonths % 12;
        return ageMonths / 12 + " tuổi" + (months > 0 ? " " + months + " tháng" : "");
    }

    String timeLeftLabel(LocalDate today) {
        if (!retirementDate.isAfter(today)) {
            return "Đã đến tuổi nghỉ hưu từ " + retirementDate.format(DATE_FORMAT);
        }
        Period left = Period.between(today, retirementDate);
        if (left.toTotalMonths() == 0) {
            return "Còn " + ChronoUnit.DAYS.between(today, retirementDate) + " ngày";
        }
        String years = left.getYears() > 0 ? left.getYears() + " năm" : "";
        String months = left.getMonths() > 0 ? left.getMonths() + " tháng" : "";
        return ("Còn " + years + " " + months).replaceAll("\\s+", " ").trim();
    }
}
