package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.TrainingHistoryDTO;
import com.vanthan.congvienchuc.dto.request.TrainingHistoryRequest;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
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
class TrainingHistoryServiceImplTest {

    @Mock
    private TrainingHistoryRepository trainingHistoryRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private TrainingHistoryServiceImpl trainingHistoryService;

    private TrainingHistory testTraining;
    private TrainingHistoryRequest testRequest;

    @BeforeEach
    void setUp() {
        testTraining = TrainingHistory.builder()
                .trainingId(1)
                .employeeId(10)
                .schoolName("Đại học Bách Khoa")
                .major("Công nghệ thông tin")
                .fromDate(LocalDate.of(2015, 9, 1))
                .toDate(LocalDate.of(2019, 6, 30))
                .trainingType("Chính quy")
                .certificate("Bằng Cử nhân")
                .notes("Tốt nghiệp loại Giỏi")
                .createdAt(LocalDateTime.now())
                .build();

        testRequest = TrainingHistoryRequest.builder()
                .schoolName("Đại học Bách Khoa")
                .major("Công nghệ thông tin")
                .fromDate(LocalDate.of(2015, 9, 1))
                .toDate(LocalDate.of(2019, 6, 30))
                .trainingType("Chính quy")
                .certificate("Bằng Cử nhân")
                .notes("Tốt nghiệp loại Giỏi")
                .build();
    }

    @Test
    @DisplayName("getByEmployeeId: Thành công khi có quyền xem")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(trainingHistoryRepository.findByEmployeeIdOrderByTrainingIdAsc(10)).thenReturn(List.of(testTraining));

        List<TrainingHistoryDTO> result = trainingHistoryService.getByEmployeeId(10);

        assertEquals(1, result.size());
        assertEquals("Đại học Bách Khoa", result.get(0).getSchoolName());
        assertEquals("Công nghệ thông tin", result.get(0).getMajor());
    }

    @Test
    @DisplayName("getByEmployeeId: Ném ForbiddenException khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> trainingHistoryService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("getByEmployeeId: Ném ResourceNotFoundException khi cán bộ không tồn tại")
    void getByEmployeeId_NotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> trainingHistoryService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("create: Thành công khi có quyền cập nhật")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(trainingHistoryRepository.save(any(TrainingHistory.class))).thenReturn(testTraining);

        TrainingHistoryDTO result = trainingHistoryService.create(10, testRequest);

        assertNotNull(result);
        assertEquals(1, result.getTrainingId());
        assertEquals(10, result.getEmployeeId());
        assertEquals("Đại học Bách Khoa", result.getSchoolName());
    }

    @Test
    @DisplayName("create: Ném ForbiddenException khi role EMPLOYEE cố tạo cho cán bộ khác")
    void create_Forbidden() {
        when(employeeProfileRepository.existsById(20)).thenReturn(true);
        when(employeeAccess.canUpdate(20)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> trainingHistoryService.create(20, testRequest));
    }

    @Test
    @DisplayName("create: Ném IllegalArgumentException khi toDate trước fromDate")
    void create_InvalidDates() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        TrainingHistoryRequest invalidRequest = TrainingHistoryRequest.builder()
                .fromDate(LocalDate.of(2020, 1, 1))
                .toDate(LocalDate.of(2019, 1, 1))
                .build();

        assertThrows(IllegalArgumentException.class, () -> trainingHistoryService.create(10, invalidRequest));
    }

    @Test
    @DisplayName("update: Thành công khi có quyền cập nhật")
    void update_Success() {
        when(trainingHistoryRepository.findById(1)).thenReturn(Optional.of(testTraining));
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(trainingHistoryRepository.save(any(TrainingHistory.class))).thenReturn(testTraining);

        TrainingHistoryDTO result = trainingHistoryService.update(1, testRequest);

        assertNotNull(result);
        assertEquals("Đại học Bách Khoa", result.getSchoolName());
    }

    @Test
    @DisplayName("update: Ném ForbiddenException khi không phải chủ sở hữu dữ liệu")
    void update_Forbidden() {
        when(trainingHistoryRepository.findById(1)).thenReturn(Optional.of(testTraining));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> trainingHistoryService.update(1, testRequest));
    }

    @Test
    @DisplayName("delete: Thành công khi có quyền xóa")
    void delete_Success() {
        when(trainingHistoryRepository.findById(1)).thenReturn(Optional.of(testTraining));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        trainingHistoryService.delete(1);

        verify(trainingHistoryRepository).delete(testTraining);
    }

    @Test
    @DisplayName("delete: Ném ForbiddenException khi không phải chủ sở hữu dữ liệu")
    void delete_Forbidden() {
        when(trainingHistoryRepository.findById(1)).thenReturn(Optional.of(testTraining));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> trainingHistoryService.delete(1));
    }
}

