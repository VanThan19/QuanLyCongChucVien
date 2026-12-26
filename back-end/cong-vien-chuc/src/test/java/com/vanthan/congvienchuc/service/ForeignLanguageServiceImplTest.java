package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.ForeignLanguageDTO;
import com.vanthan.congvienchuc.dto.request.ForeignLanguageRequest;
import com.vanthan.congvienchuc.entity.ForeignLanguage;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ForeignLanguageRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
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
class ForeignLanguageServiceImplTest {

    @Mock
    private ForeignLanguageRepository foreignLanguageRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private ForeignLanguageServiceImpl foreignLanguageService;

    private ForeignLanguage testLanguage;
    private ForeignLanguageRequest testRequest;

    @BeforeEach
    void setUp() {
        testLanguage = ForeignLanguage.builder()
                .languageId(1)
                .employeeId(10)
                .language("Tiếng Anh")
                .level("Bậc 3/6")
                .issuer("Đại học Ngoại ngữ - ĐHQGHN")
                .year(2020)
                .createdAt(LocalDateTime.now())
                .build();

        testRequest = ForeignLanguageRequest.builder()
                .language("Tiếng Anh")
                .level("Bậc 3/6")
                .issuer("Đại học Ngoại ngữ - ĐHQGHN")
                .year(2020)
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách ngoại ngữ thành công khi có quyền")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(foreignLanguageRepository.findByEmployeeIdOrderByLanguageIdAsc(10))
                .thenReturn(List.of(testLanguage));

        List<ForeignLanguageDTO> result = foreignLanguageService.getByEmployeeId(10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Tiếng Anh", result.get(0).getLanguage());
        assertEquals("Bậc 3/6", result.get(0).getLevel());
        verify(foreignLanguageRepository).findByEmployeeIdOrderByLanguageIdAsc(10);
    }

    @Test
    @DisplayName("Lấy danh sách ngoại ngữ ném ngoại lệ khi cán bộ không tồn tại")
    void getByEmployeeId_EmployeeNotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> foreignLanguageService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("Lấy danh sách ngoại ngữ ném ngoại lệ khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> foreignLanguageService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("Thêm mới chứng chỉ ngoại ngữ thành công khi có quyền")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(foreignLanguageRepository.save(any(ForeignLanguage.class))).thenReturn(testLanguage);

        ForeignLanguageDTO result = foreignLanguageService.create(10, testRequest);

        assertNotNull(result);
        assertEquals(1, result.getLanguageId());
        assertEquals("Tiếng Anh", result.getLanguage());
        verify(foreignLanguageRepository).save(any(ForeignLanguage.class));
    }

    @Test
    @DisplayName("Thêm mới chứng chỉ ngoại ngữ ném ngoại lệ khi không có quyền")
    void create_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> foreignLanguageService.create(10, testRequest));
    }

    @Test
    @DisplayName("Cập nhật chứng chỉ ngoại ngữ thành công khi có quyền")
    void update_Success() {
        when(foreignLanguageRepository.findById(1)).thenReturn(Optional.of(testLanguage));
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(foreignLanguageRepository.save(any(ForeignLanguage.class))).thenReturn(testLanguage);

        ForeignLanguageDTO result = foreignLanguageService.update(1, testRequest);

        assertNotNull(result);
        assertEquals("Tiếng Anh", result.getLanguage());
        verify(foreignLanguageRepository).save(testLanguage);
    }

    @Test
    @DisplayName("Cập nhật chứng chỉ ngoại ngữ ném ngoại lệ khi không tìm thấy ID")
    void update_NotFound() {
        when(foreignLanguageRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> foreignLanguageService.update(999, testRequest));
    }

    @Test
    @DisplayName("Cập nhật chứng chỉ ngoại ngữ ném ngoại lệ khi không có quyền")
    void update_Forbidden() {
        when(foreignLanguageRepository.findById(1)).thenReturn(Optional.of(testLanguage));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> foreignLanguageService.update(1, testRequest));
    }

    @Test
    @DisplayName("Xóa chứng chỉ ngoại ngữ thành công khi có quyền")
    void delete_Success() {
        when(foreignLanguageRepository.findById(1)).thenReturn(Optional.of(testLanguage));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        foreignLanguageService.delete(1);

        verify(foreignLanguageRepository).delete(testLanguage);
    }

    @Test
    @DisplayName("Xóa chứng chỉ ngoại ngữ ném ngoại lệ khi không tìm thấy ID")
    void delete_NotFound() {
        when(foreignLanguageRepository.findById(999)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> foreignLanguageService.delete(999));
    }

    @Test
    @DisplayName("Xóa chứng chỉ ngoại ngữ ném ngoại lệ khi không có quyền")
    void delete_Forbidden() {
        when(foreignLanguageRepository.findById(1)).thenReturn(Optional.of(testLanguage));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> foreignLanguageService.delete(1));
    }
}
