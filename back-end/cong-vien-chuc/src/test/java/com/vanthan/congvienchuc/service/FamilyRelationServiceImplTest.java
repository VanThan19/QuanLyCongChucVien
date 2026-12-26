package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.response.FamilyRelationDTO;
import com.vanthan.congvienchuc.dto.request.FamilyRelationRequest;
import com.vanthan.congvienchuc.entity.FamilyRelation;
import com.vanthan.congvienchuc.entity.FamilyRelationSide;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.FamilyRelationRepository;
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
class FamilyRelationServiceImplTest {

    @Mock
    private FamilyRelationRepository familyRelationRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private FamilyRelationServiceImpl familyRelationService;

    private FamilyRelation testRelation;
    private FamilyRelationRequest testRequest;

    @BeforeEach
    void setUp() {
        testRelation = FamilyRelation.builder()
                .relationId(1)
                .employeeId(10)
                .relationship("Vợ")
                .fullName("Nguyễn Thị A")
                .yearOfBirth(1992)
                .occupation("Giáo viên")
                .workplace("Trường THPT X")
                .address("Hà Nội")
                .details("Khỏe mạnh")
                .side(FamilyRelationSide.SELF)
                .createdAt(LocalDateTime.now())
                .build();

        testRequest = FamilyRelationRequest.builder()
                .relationship("Vợ")
                .fullName("Nguyễn Thị A")
                .yearOfBirth(1992)
                .occupation("Giáo viên")
                .workplace("Trường THPT X")
                .address("Hà Nội")
                .details("Khỏe mạnh")
                .side(FamilyRelationSide.SELF)
                .build();
    }

    @Test
    @DisplayName("getByEmployeeId: Thành công khi có quyền xem")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(familyRelationRepository.findByEmployeeIdOrderByRelationIdAsc(10)).thenReturn(List.of(testRelation));

        List<FamilyRelationDTO> result = familyRelationService.getByEmployeeId(10);

        assertEquals(1, result.size());
        assertEquals("Nguyễn Thị A", result.get(0).getFullName());
        assertEquals(FamilyRelationSide.SELF, result.get(0).getSide());
    }

    @Test
    @DisplayName("getByEmployeeId: Ném ForbiddenException khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> familyRelationService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("getByEmployeeId: Ném ResourceNotFoundException khi cán bộ không tồn tại")
    void getByEmployeeId_NotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> familyRelationService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("create: Thành công khi có quyền cập nhật")
    void create_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(familyRelationRepository.save(any(FamilyRelation.class))).thenReturn(testRelation);

        FamilyRelationDTO result = familyRelationService.create(10, testRequest);

        assertNotNull(result);
        assertEquals(1, result.getRelationId());
        assertEquals(10, result.getEmployeeId());
        assertEquals("Nguyễn Thị A", result.getFullName());
    }

    @Test
    @DisplayName("create: Ném ForbiddenException khi role EMPLOYEE cố tạo cho cán bộ khác")
    void create_Forbidden() {
        when(employeeProfileRepository.existsById(20)).thenReturn(true);
        when(employeeAccess.canUpdate(20)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> familyRelationService.create(20, testRequest));
    }

    @Test
    @DisplayName("update: Thành công khi có quyền cập nhật")
    void update_Success() {
        when(familyRelationRepository.findById(1)).thenReturn(Optional.of(testRelation));
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(familyRelationRepository.save(any(FamilyRelation.class))).thenReturn(testRelation);

        FamilyRelationDTO result = familyRelationService.update(1, testRequest);

        assertNotNull(result);
        assertEquals("Nguyễn Thị A", result.getFullName());
    }

    @Test
    @DisplayName("update: Ném ForbiddenException khi không phải chủ sở hữu dữ liệu")
    void update_Forbidden() {
        when(familyRelationRepository.findById(1)).thenReturn(Optional.of(testRelation));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> familyRelationService.update(1, testRequest));
    }

    @Test
    @DisplayName("delete: Thành công khi có quyền xóa")
    void delete_Success() {
        when(familyRelationRepository.findById(1)).thenReturn(Optional.of(testRelation));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        familyRelationService.delete(1);

        verify(familyRelationRepository).delete(testRelation);
    }

    @Test
    @DisplayName("delete: Ném ForbiddenException khi không phải chủ sở hữu dữ liệu")
    void delete_Forbidden() {
        when(familyRelationRepository.findById(1)).thenReturn(Optional.of(testRelation));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> familyRelationService.delete(1));
    }
}

