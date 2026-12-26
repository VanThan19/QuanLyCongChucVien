package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.PositionHistory;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AppointmentServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 26);

    private static EmployeeProfile leader(LocalDate appointed, LocalDate born) {
        EmployeeProfile e = new EmployeeProfile();
        e.setCurrentPosition("Trưởng khoa");
        e.setGender("Nam");
        e.setAppointmentDate(appointed);
        e.setDateOfBirth(born);
        return e;
    }

    @Test
    @DisplayName("Ghi quyết định bổ nhiệm lại thì cập nhật hồ sơ, thêm lịch sử chức vụ và ghi nhật ký")
    void recordsDecision() {
        var profiles = mock(com.vanthan.congvienchuc.repository.EmployeeProfileRepository.class);
        var histories = mock(com.vanthan.congvienchuc.repository.PositionHistoryRepository.class);
        var tracker = mock(ProfileEditTracker.class);
        var service = new AppointmentServiceImpl(profiles, histories,
                mock(com.vanthan.congvienchuc.repository.UnitRepository.class),
                mock(com.vanthan.congvienchuc.security.EmployeeAccess.class), tracker);
        EmployeeProfile e = leader(LocalDate.of(2021, 9, 1), LocalDate.of(1980, 1, 1));
        when(profiles.findActiveByIdForUpdate(1)).thenReturn(java.util.Optional.of(e));

        service.record(1, new com.vanthan.congvienchuc.dto.request.AppointmentDecisionRequest(
                com.vanthan.congvienchuc.dto.request.AppointmentDecisionRequest.Kind.REAPPOINT, "Trưởng khoa", "01/QĐ", null,
                LocalDate.of(2026, 9, 1), LocalDate.of(2031, 9, 1)));

        assertEquals(LocalDate.of(2026, 9, 1), e.getAppointmentDate());
        verify(histories).save(any(PositionHistory.class));
        verify(tracker).sectionChanged(eq(1), any(), any(), any());
    }

    @Test
    @DisplayName("Nhận đúng chức vụ quản lý, không nhầm Phó Giáo sư hay Trợ lý khoa")
    void detectsLeaders() {
        for (String title : List.of("Trưởng khoa", "Phó Trưởng bộ môn", "Phó Trưởng khoa", "Hiệu trưởng",
                "Phó Hiệu trưởng", "Giám đốc Trung tâm", "Trưởng Phòng Tổ chức Cán bộ")) {
            assertTrue(AppointmentServiceImpl.isLeader(title), title);
        }
        for (String title : List.of("Giảng viên", "Trợ lý khoa", "Phó Giáo sư", "Chuyên viên chính")) {
            assertFalse(AppointmentServiceImpl.isLeader(title), title);
        }
    }

    @Test
    @DisplayName("Chưa có quyết định thì tính 5 năm, có dòng lịch sử của lần bổ nhiệm thì lấy theo dòng đó")
    void computesTermEnd() {
        EmployeeProfile e = leader(LocalDate.of(2022, 3, 1), LocalDate.of(1980, 1, 1));
        PositionHistory row = PositionHistory.builder()
                .fromDate(LocalDate.of(2022, 3, 1)).toDate(LocalDate.of(2025, 3, 1)).build();

        assertEquals(LocalDate.of(2027, 3, 1), AppointmentServiceImpl.termEnd(e, List.of()));
        assertEquals(LocalDate.of(2025, 3, 1), AppointmentServiceImpl.termEnd(e, List.of(row)));
    }

    @Test
    @DisplayName("Phân loại hạn và gợi ý kéo dài khi còn dưới 24 tháng đến tuổi nghỉ hưu")
    void classifiesAndSuggestsExtension() {
        var soon = AppointmentServiceImpl.describe(
                leader(LocalDate.of(2022, 3, 1), LocalDate.of(1980, 1, 1)), List.of(), "", TODAY);
        var nearRetirement = AppointmentServiceImpl.describe(
                leader(LocalDate.of(2022, 3, 1), LocalDate.of(1966, 1, 1)), List.of(), "", TODAY);
        var expired = AppointmentServiceImpl.describe(
                leader(LocalDate.of(2015, 1, 1), LocalDate.of(1980, 1, 1)), List.of(), "", TODAY);

        assertEquals("DUE_SOON", soon.status());
        assertFalse(soon.suggestExtend());
        assertTrue(nearRetirement.suggestExtend());
        assertEquals("EXPIRED", expired.status());
    }
}
