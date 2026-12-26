package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.WorkHistoryDTO;
import com.vanthan.congvienchuc.dto.request.WorkHistoryRequest;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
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
class WorkHistoryServiceImplTest {

    @Mock
    private WorkHistoryRepository workHistoryRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private WorkHistoryServiceImpl workHistoryService;

    private WorkHistory testWorkHistory;
    private WorkHistoryRequest testRequest;

    @BeforeEach
    void setUp() {
        testWorkHistory = WorkHistory.builder()
                .workId(1)
                .employeeId(10)
                .fromDate(LocalDate.of(2020, 1, 1))
                .toDate(LocalDate.of(2023, 12, 31))
                .positionTitle("Chuyên viên CNTT")
                .workingUnit("Phòng Hành chính - Tổng hợp")
                .jobDescription("Quản trị hệ thống phần mềm và hạ tầng mạng")
                .notes("Hoàn thành tốt nhiệm vụ")
                .createdAt(LocalDateTime.now())
                .build();

        testRequest = WorkHistoryRequest.builder()
                .fromDate(LocalDate.of(2020, 1, 1))
                .toDate(LocalDate.of(2023, 12, 31))
                .positionTitle("Chuyên viên CNTT")
                .workingUnit("Phòng Hành chính - Tổng hợp")
                .jobDescription("Quản trị hệ thống phần mềm và hạ tầng mạng")
                .notes("Hoàn thành tốt nhiệm vụ")
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách quá trình công tác thành công khi có quyền")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(workHistoryRepository.findByEmployeeIdOrderByWorkIdAsc(10))
                .thenReturn(List.of(testWorkHistory));

        List<WorkHistoryDTO> result = workHistoryService.getByEmployeeId(10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Chuyên viên CNTT", result.get(0).getPositionTitle());
        assertEquals("Phòng Hành chính - Tổng hợp", result.get(0).getWorkingUnit());
        verify(workHistoryRepository).findByEmployeeIdOrderByWorkIdAsc(10);
    }

    @Test
    @DisplayName("Lấy danh sách quá trình công tác ném ngoại lệ khi cán bộ không tồn tại")
    void getByEmployeeId_EmployeeNotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> workHistoryService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("Lấy danh sách quá trình công tác ném ngoại lệ khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> workHistoryService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("Thêm mới quá trình công tác thành công khi có quyền")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(workHistoryRepository.save(any(WorkHistory.class))).thenReturn(testWorkHistory);

        WorkHistoryDTO result = workHistoryService.create(10, testRequest);

        assertNotNull(result);
        assertEquals(1, result.getWorkId());
        assertEquals("Chuyên viên CNTT", result.getPositionTitle());
        verify(workHistoryRepository).save(any(WorkHistory.class));
    }

    @Test
    @DisplayName("Thêm mới quá trình công tác ném ngoại lệ khi không có quyền")
    void create_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> workHistoryService.create(10, testRequest));
    }

    @Test
    @DisplayName("Thêm mới quá trình công tác ném ngoại lệ khi ngày kết thúc trước ngày bắt đầu")
    void create_InvalidDates() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        WorkHistoryRequest invalidRequest = WorkHistoryRequest.builder()
                .fromDate(LocalDate.of(2023, 1, 1))
                .toDate(LocalDate.of(2020, 1, 1))
                .positionTitle("Chuyên viên")
                .build();

        assertThrows(IllegalArgumentException.class, () -> workHistoryService.create(10, invalidRequest));
    }

    @Test
    @DisplayName("Cập nhật quá trình công tác thành công khi có quyền")
    void update_Success() {
        when(workHistoryRepository.findById(1)).thenReturn(Optional.of(testWorkHistory));
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(workHistoryRepository.save(any(WorkHistory.class))).thenReturn(testWorkHistory);

        WorkHistoryDTO result = workHistoryService.update(1, testRequest);

        assertNotNull(result);
        assertEquals("Chuyên viên CNTT", result.getPositionTitle());
        verify(workHistoryRepository).save(testWorkHistory);
    }

    @Test
    @DisplayName("Cập nhật quá trình công tác ném ngoại lệ khi không tìm thấy ID")
    void update_NotFound() {
        when(workHistoryRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> workHistoryService.update(999, testRequest));
    }

    @Test
    @DisplayName("Cập nhật quá trình công tác ném ngoại lệ khi không có quyền")
    void update_Forbidden() {
        when(workHistoryRepository.findById(1)).thenReturn(Optional.of(testWorkHistory));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> workHistoryService.update(1, testRequest));
    }

    @Test
    @DisplayName("Xóa quá trình công tác thành công khi có quyền")
    void delete_Success() {
        when(workHistoryRepository.findById(1)).thenReturn(Optional.of(testWorkHistory));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        workHistoryService.delete(1);

        verify(workHistoryRepository).delete(testWorkHistory);
    }

    @Test
    @DisplayName("Xóa quá trình công tác ném ngoại lệ khi không tìm thấy ID")
    void delete_NotFound() {
        when(workHistoryRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> workHistoryService.delete(999));
    }

    @Test
    @DisplayName("Xóa quá trình công tác ném ngoại lệ khi không có quyền")
    void delete_Forbidden() {
        when(workHistoryRepository.findById(1)).thenReturn(Optional.of(testWorkHistory));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> workHistoryService.delete(1));
    }
}
