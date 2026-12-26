package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.ProfileAttachmentDTO;
import com.vanthan.congvienchuc.entity.ProfileAttachment;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileAttachmentRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProfileAttachmentServiceImplTest {

    @Mock
    private ProfileAttachmentRepository profileAttachmentRepository;

    @Mock
    private EmployeeProfileRepository employeeProfileRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmployeeAccess employeeAccess;

    @Mock
    private ProfileEditTracker profileEditTracker;

    @InjectMocks
    private ProfileAttachmentServiceImpl profileAttachmentService;

    @TempDir
    Path tempDir;

    private ProfileAttachment testAttachment;
    private User testUser;
    private CustomUserDetails customUserDetails;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(profileAttachmentService, "uploadDir", tempDir.toString());
        profileAttachmentService.init();

        testUser = User.builder()
                .userId(5)
                .username("nguyenvana")
                .fullName("Nguyễn Văn A")
                .roles(Collections.emptySet())
                .build();

        customUserDetails = new CustomUserDetails(testUser);

        testAttachment = ProfileAttachment.builder()
                .attachmentId(1L)
                .employeeId(10)
                .fileName("test_file.pdf")
                .originalFileName("CCCD.pdf")
                .fileUrl("/api/attachments/1/download")
                .fileType("application/pdf")
                .fileSize(1024L)
                .description("Giấy tờ")
                .uploadedBy(5)
                .uploadedAt(LocalDateTime.now())
                .isDeleted(false)
                .build();
    }

    @Test
    @DisplayName("Lấy danh sách hồ sơ số hóa thành công khi có quyền")
    void getByEmployeeId_Success() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(true);
        when(profileAttachmentRepository.findByEmployeeIdAndIsDeletedFalseOrderByAttachmentIdDesc(10))
                .thenReturn(List.of(testAttachment));
        when(userRepository.findAllById(Set.of(5))).thenReturn(List.of(testUser));

        List<ProfileAttachmentDTO> result = profileAttachmentService.getByEmployeeId(10);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("CCCD.pdf", result.get(0).getOriginalFileName());
        assertEquals("Nguyễn Văn A", result.get(0).getUploaderName());
        verify(profileAttachmentRepository).findByEmployeeIdAndIsDeletedFalseOrderByAttachmentIdDesc(10);
    }

    @Test
    @DisplayName("Lấy danh sách hồ sơ số hóa ném ngoại lệ khi cán bộ không tồn tại")
    void getByEmployeeId_EmployeeNotFound() {
        when(employeeProfileRepository.existsById(99)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> profileAttachmentService.getByEmployeeId(99));
    }

    @Test
    @DisplayName("Lấy danh sách hồ sơ số hóa ném ngoại lệ khi không có quyền xem")
    void getByEmployeeId_Forbidden() {
        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canView(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> profileAttachmentService.getByEmployeeId(10));
    }

    @Test
    @DisplayName("Tải lên hồ sơ số hóa thành công khi có quyền")
    void upload_Success() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "CCCD.pdf", "application/pdf", "Dummy PDF Content".getBytes()
        );

        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);
        when(employeeAccess.requireUser()).thenReturn(customUserDetails);
        when(profileAttachmentRepository.save(any(ProfileAttachment.class))).thenReturn(testAttachment);

        ProfileAttachmentDTO result = profileAttachmentService.upload(10, file, "Giấy tờ", "Căn cước công dân");

        assertNotNull(result);
        assertEquals("CCCD.pdf", result.getOriginalFileName());
        assertEquals("Nguyễn Văn A", result.getUploaderName());
    }

    @Test
    @DisplayName("Tải lên hồ sơ số hóa ném ngoại lệ khi tệp tin rỗng")
    void upload_EmptyFile() {
        MockMultipartFile file = new MockMultipartFile("file", "empty.pdf", "application/pdf", new byte[0]);

        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> profileAttachmentService.upload(10, file, "Giấy tờ", null));
    }

    @Test
    @DisplayName("Tải lên hồ sơ số hóa ném ngoại lệ khi định dạng tệp không hợp lệ")
    void upload_InvalidExtension() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "script.exe", "application/octet-stream", "Executable code".getBytes()
        );

        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> profileAttachmentService.upload(10, file, "Khác", null));
    }

    @Test
    @DisplayName("Tải lên hồ sơ số hóa ném ngoại lệ khi không có quyền")
    void upload_Forbidden() {
        MockMultipartFile file = new MockMultipartFile("file", "CCCD.pdf", "application/pdf", "PDF".getBytes());

        when(employeeProfileRepository.existsById(10)).thenReturn(true);
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> profileAttachmentService.upload(10, file, "Giấy tờ", null));
    }

    @Test
    @DisplayName("Xóa hồ sơ số hóa thành công khi có quyền")
    void delete_Success() {
        when(profileAttachmentRepository.findByAttachmentIdAndIsDeletedFalse(1L))
                .thenReturn(Optional.of(testAttachment));
        when(employeeAccess.canUpdate(10)).thenReturn(true);

        profileAttachmentService.delete(1L);

        verify(profileAttachmentRepository).save(testAttachment);
        assertEquals(true, testAttachment.isDeleted());
    }

    @Test
    @DisplayName("Xóa hồ sơ số hóa ném ngoại lệ khi không tìm thấy ID")
    void delete_NotFound() {
        when(profileAttachmentRepository.findByAttachmentIdAndIsDeletedFalse(999L))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> profileAttachmentService.delete(999L));
    }

    @Test
    @DisplayName("Xóa hồ sơ số hóa ném ngoại lệ khi không có quyền")
    void delete_Forbidden() {
        when(profileAttachmentRepository.findByAttachmentIdAndIsDeletedFalse(1L))
                .thenReturn(Optional.of(testAttachment));
        when(employeeAccess.canUpdate(10)).thenReturn(false);

        assertThrows(ForbiddenException.class, () -> profileAttachmentService.delete(1L));
    }
}
