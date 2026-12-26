package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.DuplicateResourceException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

/** Cán bộ không tự duyệt được hồ sơ của mình bằng cách gửi kèm profileStatus. */
@ExtendWith(MockitoExtension.class)
class EmployeeProfileStatusTest {

    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private com.vanthan.congvienchuc.repository.UserRepository userRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private AuditLogService auditLogService;
    @Mock private ProfileEditTracker profileEditTracker;
    @Spy private EmployeeProfileMapper mapper = new EmployeeProfileMapper();
    @InjectMocks private EmployeeProfileServiceImpl service;

    private EmployeeProfile profile;

    @BeforeEach
    void setUp() {
        profile = EmployeeProfile.builder()
                .employeeId(10).employeeCode("CB010").unitId(5).birthName("Nguyễn Văn A")
                .profileStatus(ProfileStatus.DRAFT).build();
        lenient().when(profileRepository.findActiveById(10)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.findActiveByIdForUpdate(10)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        lenient().when(employeeAccess.canUpdate(10)).thenReturn(true);
        lenient().when(employeeAccess.requireUser()).thenReturn(user("EMPLOYEE"));
    }

    private CustomUserDetails user(String role) {
        return new CustomUserDetails(User.builder()
                .userId(1).username("CB010").fullName("A").unitId(5).active(true)
                .roles(Set.of(Role.builder().roleId(1).roleCode(role).roleName(role).active(true).build()))
                .build());
    }

    private EmployeeProfileRequest request(ProfileStatus status) {
        EmployeeProfileRequest request = new EmployeeProfileRequest();
        request.setUnitId(5);
        request.setEmployeeCode("CB010");
        request.setBirthName("Nguyễn Văn B");
        request.setProfileStatus(status);
        request.setStaffCategory(StaffCategory.CONG_CHUC);
        return request;
    }

    private void linkToProfile() {
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(1);
        link.setEmployeeId(10);
        lenient().when(linkRepository.findByUserId(1)).thenReturn(Optional.of(link));
        lenient().when(profileRepository.findById(10)).thenReturn(Optional.of(profile));
    }

    @ParameterizedTest
    @CsvSource({"DRAFT,DRAFT", "REJECTED,REJECTED", "PENDING,PENDING", "APPROVED,PENDING", "ACTIVE,PENDING"})
    @DisplayName("Cán bộ sửa hồ sơ: trạng thái APPROVED gửi lên bị bỏ qua, hồ sơ đã duyệt chuyển về chờ duyệt")
    void update_byEmployee(ProfileStatus before, ProfileStatus after) {
        profile.setProfileStatus(before);
        service.update(10, request(ProfileStatus.APPROVED));
        assertEquals(after, profile.getProfileStatus());
        assertEquals("Nguyễn Văn B", profile.getBirthName());
    }

    @Test
    @DisplayName("Phòng TCCB sửa hồ sơ thì trạng thái giữ nguyên, không chọn thẳng được Đã duyệt")
    void update_byStaff() {
        lenient().when(employeeAccess.isStaffFor(10)).thenReturn(true);
        service.update(10, request(ProfileStatus.APPROVED));
        assertEquals(ProfileStatus.DRAFT, profile.getProfileStatus());
        assertEquals("Nguyễn Văn B", profile.getBirthName());
    }

    @Test
    @DisplayName("Phòng TCCB lập hồ sơ mới cũng là dự thảo")
    void create_byStaff() {
        lenient().when(employeeAccess.requireUser()).thenReturn(user("HR_OFFICER"));
        assertEquals(ProfileStatus.DRAFT, service.create(request(ProfileStatus.APPROVED)).getProfileStatus());
    }

    @Test
    @DisplayName("Cán bộ tạo hồ sơ mới luôn là dự thảo")
    void create_byEmployee() {
        service.create(request(ProfileStatus.APPROVED));
        ArgumentCaptor<EmployeeProfile> captor = ArgumentCaptor.forClass(EmployeeProfile.class);
        verify(profileRepository).saveAndFlush(captor.capture());
        assertEquals(ProfileStatus.DRAFT, captor.getValue().getProfileStatus());
    }

    @Test
    @DisplayName("Cán bộ không dùng đường tạo mới để sửa hồ sơ đang khóa")
    void create_onLockedProfile() {
        linkToProfile();
        profile.setProfileStatus(ProfileStatus.APPROVED);
        lenient().when(employeeAccess.canUpdate(10)).thenReturn(false);

        EmployeeProfileRequest request = request(ProfileStatus.APPROVED);
        assertThrows(ForbiddenException.class, () -> service.create(request));

        assertEquals("Nguyễn Văn A", profile.getBirthName());
        verify(profileRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Cán bộ không tự khôi phục được hồ sơ đã xóa")
    void create_cannotRestoreDeleted() {
        linkToProfile();
        profile.setProfileStatus(ProfileStatus.APPROVED);
        profile.setDeleted(true);

        EmployeeProfileRequest own = request(ProfileStatus.APPROVED);
        assertThrows(ForbiddenException.class, () -> service.create(own));

        assertTrue(profile.isDeleted());
        assertEquals(ProfileStatus.APPROVED, profile.getProfileStatus());
    }

    @Test
    @DisplayName("Phòng TCCB khôi phục theo mã cán bộ thì hồ sơ về dự thảo, hồ sơ chưa xóa thì báo không có")
    void restore_byHrAsDraft() {
        lenient().when(profileRepository.findByEmployeeCodeIgnoreCase("CB010")).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.existsByEmployeeCodeIgnoreCase("CB010")).thenReturn(true);
        lenient().when(employeeAccess.requireUser()).thenReturn(user("HR_OFFICER"));
        profile.setProfileStatus(ProfileStatus.APPROVED);
        assertThrows(ResourceNotFoundException.class, () -> service.restore("CB010"));

        profile.setDeleted(true);
        EmployeeProfileRequest sameCode = request(null);
        String message = assertThrows(DuplicateResourceException.class, () -> service.create(sameCode)).getMessage();
        assertEquals("Mã cán bộ CB010 thuộc hồ sơ đã xóa của Nguyễn Văn A", message);

        User locked = User.builder().userId(9).username("CB010").active(false).unitId(1)
                .roles(new java.util.HashSet<>()).build();
        lenient().when(userRepository.findByUsernameWithRoles("CB010")).thenReturn(Optional.of(locked));

        service.restore(" CB010 ");
        org.junit.jupiter.api.Assertions.assertTrue(locked.isActive());
        assertFalse(profile.isDeleted());
        assertEquals(ProfileStatus.DRAFT, profile.getProfileStatus());
    }
}
