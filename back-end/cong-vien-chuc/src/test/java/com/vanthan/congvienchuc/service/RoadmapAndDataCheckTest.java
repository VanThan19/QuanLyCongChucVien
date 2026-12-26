package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.repository.ContractRepository;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RoadmapAndDataCheckTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 26);

    private final SalaryHistoryService salary = mock(SalaryHistoryService.class);
    private final RoadmapServiceImpl roadmap = new RoadmapServiceImpl(null, null, salary,
            mock(ContractRepository.class), mock(DisciplineAndRewardRepository.class),
            mock(com.vanthan.congvienchuc.repository.PositionHistoryRepository.class));

    private static EmployeeProfile employee() {
        EmployeeProfile e = new EmployeeProfile();
        e.setEmployeeId(1);
        e.setGender("Nam");
        e.setDateOfBirth(LocalDate.of(1980, 5, 10));
        return e;
    }

    private static WorkHistory work(LocalDate from, LocalDate to) {
        WorkHistory w = new WorkHistory();
        w.setFromDate(from);
        w.setToDate(to);
        return w;
    }

    @Test
    @DisplayName("Tính thử khiển trách: công chức lùi 6 tháng, viên chức 3 tháng")
    void scenarioDelaysPayRise() {
        EmployeeProfile e = employee();
        when(salary.forecastPayRise(e)).thenReturn(
                new PayRiseForecast(LocalDate.of(2025, 1, 1), "Chuyên viên", 3, false, 0, null, false));

        e.setStaffCategory(StaffCategory.VIEN_CHUC);
        var servant = roadmap.build(e, RoadmapService.Scenario.REPRIMAND, TODAY).milestones().get(0);
        e.setStaffCategory(StaffCategory.CONG_CHUC);
        var official = roadmap.build(e, RoadmapService.Scenario.REPRIMAND, TODAY).milestones().get(0);

        assertEquals(LocalDate.of(2028, 1, 1), servant.baseDate());
        assertEquals(LocalDate.of(2028, 4, 1), servant.date());
        assertEquals(LocalDate.of(2028, 7, 1), official.date());
    }

    @Test
    @DisplayName("Thiếu dữ liệu thì nói rõ, không đoán ngày")
    void reportsMissingData() {
        EmployeeProfile e = employee();
        e.setDateOfBirth(null);

        var result = roadmap.build(e, RoadmapService.Scenario.NONE, TODAY);

        assertTrue(result.milestones().isEmpty());
        assertEquals(2, result.missing().size());
    }

    @Test
    @DisplayName("Phát hiện ngày vào Đảng ngược và tuyển dụng khi chưa đủ tuổi")
    void findsContradictoryDates() {
        EmployeeProfile e = employee();
        e.setRecruitmentDate(LocalDate.of(1995, 1, 1));
        e.setPartyJoinDate(LocalDate.of(2010, 6, 1));
        e.setOfficialPartyDate(LocalDate.of(2009, 6, 1));

        var issues = DataCheckServiceImpl.check(e, List.of(), List.of(), TODAY);

        assertEquals(2, issues.stream().filter(i -> i.error()).count());
    }

    @Test
    @DisplayName("Quá trình công tác chồng nhau hoặc trống lâu thì nhắc xem lại, hồ sơ liền mạch thì không")
    void checksWorkPeriods() {
        EmployeeProfile e = employee();
        var continuous = List.of(work(LocalDate.of(2005, 1, 1), LocalDate.of(2010, 1, 1)),
                work(LocalDate.of(2010, 1, 1), null));
        var overlapping = List.of(work(LocalDate.of(2005, 1, 1), LocalDate.of(2010, 1, 1)),
                work(LocalDate.of(2008, 1, 1), null));
        var gap = List.of(work(LocalDate.of(2005, 1, 1), LocalDate.of(2007, 1, 1)),
                work(LocalDate.of(2010, 1, 1), null));

        assertTrue(DataCheckServiceImpl.check(e, continuous, List.of(), TODAY).isEmpty());
        assertEquals(1, DataCheckServiceImpl.check(e, overlapping, List.of(), TODAY).size());
        assertEquals(1, DataCheckServiceImpl.check(e, gap, List.of(), TODAY).size());
    }
}
