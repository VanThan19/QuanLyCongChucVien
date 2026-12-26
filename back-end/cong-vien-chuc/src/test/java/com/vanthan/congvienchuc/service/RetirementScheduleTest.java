package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import java.time.LocalDate;
import java.time.YearMonth;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Đối chiếu với Phụ lục I Nghị định 135/2020/NĐ-CP. */
class RetirementScheduleTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 23);

    @ParameterizedTest(name = "{0} sinh {1} đến {2}: {3}")
    @DisplayName("Tuổi và tháng nghỉ hưu đúng từng khoảng tháng sinh của Phụ lục I")
    @CsvSource({
        "Nam, 1961-01, 1961-09, 60 tuổi 3 tháng, 2021-05",
        "Nam, 1961-10, 1962-06, 60 tuổi 6 tháng, 2022-05",
        "Nam, 1962-07, 1963-03, 60 tuổi 9 tháng, 2023-05",
        "Nam, 1963-04, 1963-12, 61 tuổi, 2024-05",
        "Nam, 1964-01, 1964-09, 61 tuổi 3 tháng, 2025-05",
        "Nam, 1964-10, 1965-06, 61 tuổi 6 tháng, 2026-05",
        "Nam, 1965-07, 1966-03, 61 tuổi 9 tháng, 2027-05",
        "Nam, 1966-04, 1990-12, 62 tuổi, 2028-05",
        "Nữ, 1966-01, 1966-08, 55 tuổi 4 tháng, 2021-06",
        "Nữ, 1966-09, 1967-04, 55 tuổi 8 tháng, 2022-06",
        "Nữ, 1967-05, 1967-12, 56 tuổi, 2023-06",
        "Nữ, 1968-01, 1968-08, 56 tuổi 4 tháng, 2024-06",
        "Nữ, 1968-09, 1969-04, 56 tuổi 8 tháng, 2025-06",
        "Nữ, 1969-05, 1969-12, 57 tuổi, 2026-06",
        "Nữ, 1970-01, 1970-08, 57 tuổi 4 tháng, 2027-06",
        "Nữ, 1970-09, 1971-04, 57 tuổi 8 tháng, 2028-06",
        "Nữ, 1971-05, 1971-12, 58 tuổi, 2029-06",
        "Nữ, 1972-01, 1972-08, 58 tuổi 4 tháng, 2030-06",
        "Nữ, 1972-09, 1973-04, 58 tuổi 8 tháng, 2031-06",
        "Nữ, 1973-05, 1973-12, 59 tuổi, 2032-06",
        "Nữ, 1974-01, 1974-08, 59 tuổi 4 tháng, 2033-06",
        "Nữ, 1974-09, 1975-04, 59 tuổi 8 tháng, 2034-06",
        "Nữ, 1975-05, 1990-12, 60 tuổi, 2035-06"
    })
    void matchesAppendix(String gender, YearMonth from, YearMonth to, String age, YearMonth firstRetirement) {
        YearMonth expected = firstRetirement;
        for (YearMonth birth = from; !birth.isAfter(to); birth = birth.plusMonths(1)) {
            RetirementSchedule schedule = RetirementSchedule.of(birth.atEndOfMonth(), gender);
            assertEquals(age, schedule.ageLabel(), birth.toString());
            assertEquals(expected.atDay(1), schedule.retirementDate(), birth.toString());
            expected = expected.plusMonths(1);
        }
    }

    @Test
    @DisplayName("Nữ sinh 10/12/1969 nghỉ từ 01/01/2027, không phải năm 2029")
    void womanBornDecember1969() {
        RetirementSchedule schedule = RetirementSchedule.of(LocalDate.of(1969, 12, 10), "Nữ");
        assertEquals(LocalDate.of(2027, 1, 1), schedule.retirementDate());
        assertEquals(1, schedule.yearsLeft(TODAY));
        assertEquals("Còn 9 ngày", schedule.timeLeftLabel(TODAY));
    }

    private EmployeeProfile born(int year, int month) {
        return EmployeeProfile.builder().employeeId(1).gender("Nam").dateOfBirth(LocalDate.of(year, month, 5)).build();
    }

    @Test
    @DisplayName("Danh sách cận nghỉ hưu gồm người còn tối đa 3 năm và người đã quá tuổi, bỏ hồ sơ ngừng hoạt động")
    void dueSoon_window() {
        assertEquals("Còn 2 năm 11 tháng", RetirementSchedule.dueSoon(born(1967, 11), TODAY).orElseThrow().timeLeftLabel(TODAY));
        assertTrue(RetirementSchedule.dueSoon(born(1967, 12), TODAY).isEmpty());

        RetirementSchedule overdue = RetirementSchedule.dueSoon(born(1963, 4), TODAY).orElseThrow();
        assertEquals(0, overdue.yearsLeft(TODAY));
        assertEquals("Đã đến tuổi nghỉ hưu từ 01/05/2024", overdue.timeLeftLabel(TODAY));

        EmployeeProfile inactive = born(1963, 4);
        inactive.setProfileStatus(ProfileStatus.INACTIVE);
        assertTrue(RetirementSchedule.dueSoon(inactive, TODAY).isEmpty());
        assertTrue(RetirementSchedule.dueSoon(EmployeeProfile.builder().build(), TODAY).isEmpty());
    }
}
