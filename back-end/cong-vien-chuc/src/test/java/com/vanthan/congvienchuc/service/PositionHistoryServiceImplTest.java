package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.PositionHistoryDTO;
import com.vanthan.congvienchuc.dto.request.PositionHistoryRequest;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PositionHistoryServiceImplTest {

    @Mock
    private PositionHistoryRepository positionHistoryRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private PositionHistoryServiceImpl positionHistoryService;

    private PositionHistory testPosition;
    private PositionHistoryRequest testRequest;

    @BeforeEach
    void setUp() {
        testPosition = PositionHistory.builder()
                .positionHistoryId(1)
                .employeeId(10)
                .positionTitle("Chuyên viên")
                .unitName("Phòng Công chức - Viên chức, Sở Nội vụ")
                .fromDate(LocalDate.of(2015, 3, 1))
                .toDate(LocalDate.of(2020, 3, 14))
                .decisionNumber("456/QĐ-SNV")
                .decisionDate(LocalDate.of(2015, 2, 20))
                .notes("Bổ nhiệm chức danh chuyên viên")
                .createdAt(LocalDateTime.now())
                .build();

        testRequest = PositionHistoryRequest.builder()
                .positionTitle("Chuyên viên")
                .unitName("Phòng Công chức - Viên chức, Sở Nội vụ")
                .fromDate(LocalDate.of(2015, 3, 1))
                .toDate(LocalDate.of(2020, 3, 14))
                .decisionNumber("456/QĐ-SNV")
                .decisionDate(LocalDate.of(2015, 2, 20))
                .notes("Bổ nhiệm chức danh chuyên viên")
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách lịch sử chức vụ thành công khi có quyền")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(positionHistoryRepository.findByEmployeeIdOrderByPositionHistoryIdAsc(10))
                .thenReturn(List.of(testPosition));

        List<PositionHistoryDTO> result = positionHistoryService.getByEmployeeId(10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Chuyên viên", result.get(0).getPositionTitle());
        assertEquals("456/QĐ-SNV", result.get(0).getDecisionNumber());
        verify(positionHistoryRepository).findByEmployeeIdOrderByPositionHistoryIdAsc(10);
    }

    @Test
    @DisplayName("Lấy danh sách lịch sử chức vụ ném ngoại lệ khi cán bộ không tồn tại")
    void getByEmployeeId_EmployeeNotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> positionHistoryService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("Lấy danh sách lịch sử chức vụ ném ngoại lệ khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> positionHistoryService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("Thêm mới lịch sử chức vụ thành công khi có quyền")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(positionHistoryRepository.save(any(PositionHistory.class))).thenReturn(testPosition);

        PositionHistoryDTO result = positionHistoryService.create(10, testRequest);

        assertNotNull(result);
        assertEquals(1, result.getPositionHistoryId());
        assertEquals("Chuyên viên", result.getPositionTitle());
        verify(positionHistoryRepository).save(any(PositionHistory.class));
    }

    @Test
    @DisplayName("Thêm mới lịch sử chức vụ ném ngoại lệ khi không có quyền")
    void create_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> positionHistoryService.create(10, testRequest));
    }

    @Test
    @DisplayName("Thêm mới lịch sử chức vụ ném ngoại lệ khi ngày kết thúc trước ngày bắt đầu")
    void create_InvalidDates() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        PositionHistoryRequest invalidRequest = PositionHistoryRequest.builder()
                .positionTitle("Chuyên viên")
                .fromDate(LocalDate.of(2023, 1, 1))
                .toDate(LocalDate.of(2020, 1, 1))
                .build();

        assertThrows(IllegalArgumentException.class, () -> positionHistoryService.create(10, invalidRequest));
    }

    @Test
    @DisplayName("Cập nhật lịch sử chức vụ thành công khi có quyền")
    void update_Success() {
        when(positionHistoryRepository.findById(1)).thenReturn(Optional.of(testPosition));
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(positionHistoryRepository.save(any(PositionHistory.class))).thenReturn(testPosition);

        PositionHistoryDTO result = positionHistoryService.update(1, testRequest);

        assertNotNull(result);
        assertEquals("Chuyên viên", result.getPositionTitle());
        verify(positionHistoryRepository).save(testPosition);
    }

    @Test
    @DisplayName("Cập nhật lịch sử chức vụ ném ngoại lệ khi không tìm thấy ID")
    void update_NotFound() {
        when(positionHistoryRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> positionHistoryService.update(999, testRequest));
    }

    @Test
    @DisplayName("Cập nhật lịch sử chức vụ ném ngoại lệ khi không có quyền")
    void update_Forbidden() {
        when(positionHistoryRepository.findById(1)).thenReturn(Optional.of(testPosition));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> positionHistoryService.update(1, testRequest));
    }

    @Test
    @DisplayName("Xóa lịch sử chức vụ thành công khi có quyền")
    void delete_Success() {
        when(positionHistoryRepository.findById(1)).thenReturn(Optional.of(testPosition));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        positionHistoryService.delete(1);

        verify(positionHistoryRepository).delete(testPosition);
    }

    @Test
    @DisplayName("Xóa lịch sử chức vụ ném ngoại lệ khi không tìm thấy ID")
    void delete_NotFound() {
        when(positionHistoryRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> positionHistoryService.delete(999));
    }

    @Test
    @DisplayName("Xóa lịch sử chức vụ ném ngoại lệ khi không có quyền")
    void delete_Forbidden() {
        when(positionHistoryRepository.findById(1)).thenReturn(Optional.of(testPosition));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> positionHistoryService.delete(1));
    }
}
