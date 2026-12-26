package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.request.CreateUserRequest;
import com.vanthan.congvienchuc.dto.request.ResetPasswordRequest;
import com.vanthan.congvienchuc.dto.request.UpdateUserRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import com.vanthan.congvienchuc.security.HybridPasswordEncoder;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Tài khoản cán bộ phải nối đúng hồ sơ Phòng TCCB đã lập và luôn cùng đơn vị với hồ sơ. */
@ExtendWith(MockitoExtension.class)
class AccountProfileLinkTest {

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private EmployeeAccess employeeAccess;
    @Mock private AuditLogService auditLogService;
    private AdminServiceImpl service;
    private EmployeeProfile profile;

    @BeforeEach
    void setUp() {
        service = new AdminServiceImpl(userRepository, roleRepository, unitRepository, profileRepository,
                linkRepository, new HybridPasswordEncoder(), employeeAccess, auditLogService);
        profile = EmployeeProfile.builder().employeeId(5).employeeCode("GV005").birthName("GV 5").unitId(3)
                .profileStatus(ProfileStatus.DRAFT).build();
        lenient().when(roleRepository.findByRoleCode(anyString())).thenAnswer(call -> Optional.of(role(call.getArgument(0))));
        lenient().when(unitRepository.existsById(anyInt())).thenReturn(true);
        lenient().when(profileRepository.findByEmployeeCodeIgnoreCase("GV005")).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.findActiveById(5)).thenReturn(Optional.of(profile));
        lenient().when(profileRepository.save(any())).thenAnswer(call -> {
            EmployeeProfile saved = call.getArgument(0);
            saved.setEmployeeId(77);
            return saved;
        });
        lenient().when(userRepository.save(any())).thenAnswer(call -> {
            User saved = call.getArgument(0);
            if (saved.getUserId() == null) saved.setUserId(50);
            return saved;
        });
    }

    private static Role role(String code) {
        return Role.builder().roleId(code.hashCode()).roleCode(code).roleName(code).active(true).build();
    }

    private CreateUserRequest create(String username, Integer unitId, String... roles) {
        return CreateUserRequest.builder().username(username).password("tam-thoi-1").fullName("GV").unitId(unitId)
                .roleCodes(List.of(roles)).build();
    }

    private UpdateUserRequest update(Integer unitId, Boolean active, String... roles) {
        return UpdateUserRequest.builder().fullName("GV").unitId(unitId).active(active).roleCodes(List.of(roles)).build();
    }

    private User existingUser(int id, String username, Integer unitId, String... roles) {
        Set<Role> roleSet = new HashSet<>();
        for (String code : roles) roleSet.add(role(code));
        User user = User.builder().userId(id).username(username).fullName("GV").unitId(unitId).active(true).roles(roleSet).build();
        lenient().when(userRepository.findById(id)).thenReturn(Optional.of(user));
        return user;
    }

    private UserEmployeeLink link(int userId, int employeeId) {
        UserEmployeeLink link = new UserEmployeeLink();
        link.setUserId(userId);
        link.setEmployeeId(employeeId);
        return link;
    }

    @Test
    @DisplayName("Đã có hồ sơ cùng mã cán bộ thì nối vào hồ sơ đó, đơn vị lấy theo hồ sơ")
    void linksExistingProfile() {
        assertEquals(3, service.createUser(create("GV005", null, "EMPLOYEE")).getUnitId());

        verify(profileRepository, never()).save(any());
        ArgumentCaptor<UserEmployeeLink> captor = ArgumentCaptor.forClass(UserEmployeeLink.class);
        verify(linkRepository).save(captor.capture());
        assertEquals(50, captor.getValue().getUserId());
        assertEquals(5, captor.getValue().getEmployeeId());
    }

    @Test
    @DisplayName("Chưa có hồ sơ thì lập hồ sơ dự thảo đúng đơn vị đã chọn")
    void createsDraftProfile() {
        service.createUser(create("GV006", 4, "EMPLOYEE"));
        ArgumentCaptor<EmployeeProfile> captor = ArgumentCaptor.forClass(EmployeeProfile.class);
        verify(profileRepository).save(captor.capture());
        assertEquals(4, captor.getValue().getUnitId());
        assertEquals("GV006", captor.getValue().getEmployeeCode());
        assertEquals(ProfileStatus.DRAFT, captor.getValue().getProfileStatus());
    }

    @Test
    @DisplayName("Cán bộ và trưởng đơn vị bắt buộc có đơn vị, vai trò toàn cơ quan thì không")
    void requiresUnit() {
        CreateUserRequest employee = create("GV006", null, "EMPLOYEE");
        CreateUserRequest manager = create("truongkhoa", null, "UNIT_MANAGER");
        assertThrows(BadRequestException.class, () -> service.createUser(employee));
        assertThrows(BadRequestException.class, () -> service.createUser(manager));
        verify(userRepository, never()).save(any());
        service.createUser(create("tccb", null, "HR_OFFICER"));
        verify(userRepository).save(any());
    }

    @Test
    @DisplayName("Không nối hồ sơ đã xóa hoặc hồ sơ của tài khoản khác")
    void refusesUnavailableProfile() {
        CreateUserRequest request = create("GV005", 3, "EMPLOYEE");
        when(linkRepository.findByEmployeeId(5)).thenReturn(Optional.of(link(9, 5)));
        assertThrows(BadRequestException.class, () -> service.createUser(request));
        profile.setDeleted(true);
        assertThrows(BadRequestException.class, () -> service.createUser(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Admin không đổi được đơn vị khác với hồ sơ, tài khoản lệch thì chọn lại đúng đơn vị của hồ sơ")
    void accountFollowsProfileUnit() {
        User user = existingUser(50, "GV005", 1, "EMPLOYEE");
        when(linkRepository.findByUserId(50)).thenReturn(Optional.of(link(50, 5)));
        UpdateUserRequest other = update(8, true, "EMPLOYEE");
        assertThrows(BadRequestException.class, () -> service.updateUser(50, other));
        // Form gửi trống vì ô đơn vị bị khóa khi tài khoản đã nối hồ sơ
        service.updateUser(50, update(null, true, "EMPLOYEE"));
        assertEquals(3, user.getUnitId());
    }

    @Test
    @DisplayName("Hồ sơ đã nối bị xóa thì vẫn sửa được tài khoản và giữ đơn vị cũ")
    void deletedLinkedProfile_keepsUnit() {
        User user = existingUser(50, "GV005", 4, "EMPLOYEE");
        when(linkRepository.findByUserId(50)).thenReturn(Optional.of(link(50, 5)));
        when(profileRepository.findActiveById(5)).thenReturn(Optional.empty());
        service.updateUser(50, update(null, false, "EMPLOYEE"));
        assertEquals(4, user.getUnitId());
        assertEquals(false, user.isActive());
    }

    @Test
    @DisplayName("Admin không tự khóa, không tự bỏ quyền quản trị của mình")
    void adminCannotLockSelf() {
        User admin = existingUser(1, "admin", null, "ADMIN");
        when(employeeAccess.currentUserOrNull()).thenReturn(new CustomUserDetails(admin));

        assertThrows(BadRequestException.class, () -> service.toggleUserStatus(1));
        UpdateUserRequest locked = update(null, false, "ADMIN");
        assertThrows(BadRequestException.class, () -> service.updateUser(1, locked));
        UpdateUserRequest demoted = update(null, true, "HR_OFFICER");
        assertThrows(BadRequestException.class, () -> service.updateUser(1, demoted));
        assertTrue(admin.isActive());

        User other = existingUser(2, "admin2", null, "ADMIN");
        service.toggleUserStatus(2);
        assertEquals(false, other.isActive());
    }

    @Test
    @DisplayName("Trưởng đơn vị có tên đăng nhập khác mã cán bộ được nối vào hồ sơ do quản trị viên chọn")
    void linksChosenProfile() {
        User manager = existingUser(4, "truongkhoa1", 1, "UNIT_MANAGER");
        UpdateUserRequest request = update(null, true, "UNIT_MANAGER", "EMPLOYEE");
        assertThrows(BadRequestException.class, () -> service.updateUser(4, request), "Không chọn hồ sơ thì không tự lập hồ sơ thứ hai");
        verify(linkRepository, never()).save(any());

        request.setEmployeeId(5);
        service.updateUser(4, request);
        verify(profileRepository, never()).save(any());
        ArgumentCaptor<UserEmployeeLink> captor = ArgumentCaptor.forClass(UserEmployeeLink.class);
        verify(linkRepository).save(captor.capture());
        assertEquals(4, captor.getValue().getUserId());
        assertEquals(5, captor.getValue().getEmployeeId());
        assertEquals(3, manager.getUnitId(), "Đơn vị lấy theo hồ sơ");
    }

    @Test
    @DisplayName("Tạo tài khoản trưởng đơn vị và chọn luôn hồ sơ, không chọn hồ sơ đã có tài khoản khác")
    void createsManagerWithChosenProfile() {
        CreateUserRequest request = create("truongkhoa2", null, "UNIT_MANAGER");
        request.setEmployeeId(5);
        assertEquals(3, service.createUser(request).getUnitId());
        verify(linkRepository).save(any());

        when(linkRepository.findByEmployeeId(5)).thenReturn(Optional.of(link(9, 5)));
        assertThrows(BadRequestException.class, () -> service.createUser(request));
    }

    @Test
    @DisplayName("Nối nhầm hồ sơ thì đổi được sang hồ sơ khác, gửi lại đúng hồ sơ cũ thì không nối lại")
    void relinksToAnotherProfile() {
        User user = existingUser(50, "truongkhoa1", 4, "UNIT_MANAGER");
        UserEmployeeLink current = link(50, 77);
        when(linkRepository.findByUserId(50)).thenReturn(Optional.of(current));
        when(profileRepository.findActiveById(77)).thenReturn(Optional.of(
                EmployeeProfile.builder().employeeId(77).employeeCode("X").birthName("X").unitId(4).build()));
        UpdateUserRequest request = update(null, true, "UNIT_MANAGER");
        request.setEmployeeId(77);
        service.updateUser(50, request);
        verify(linkRepository, never()).save(any());

        request.setEmployeeId(5);
        service.updateUser(50, request);
        verify(linkRepository).save(current);
        assertEquals(5, current.getEmployeeId());
        assertEquals(3, user.getUnitId());
    }

    @Test
    @DisplayName("Thao tác tài khoản đều có nhật ký và không lộ mật khẩu")
    void accountChanges_areLogged() {
        service.createUser(create("GV005", null, "EMPLOYEE"));
        User user = existingUser(60, "cb60", 1, "HR_OFFICER");
        service.updateUser(60, update(1, true, "HR_OFFICER")); // không đổi gì nên không ghi
        service.updateUser(60, update(1, true, "HR_MANAGER"));
        service.resetPassword(60, new ResetPasswordRequest("mat-khau-moi"));
        service.toggleUserStatus(60);
        service.toggleUserStatus(60);

        ArgumentCaptor<String> action = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> before = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> after = ArgumentCaptor.forClass(String.class);
        verify(auditLogService, atLeastOnce()).logByCurrentUser(action.capture(), eq("User"), anyString(), before.capture(), after.capture());
        assertEquals(List.of("CREATE", "UPDATE", "RESET_PASSWORD", "LOCK_ACCOUNT", "UNLOCK_ACCOUNT"), action.getAllValues());
        assertTrue(before.getAllValues().get(1).contains("vai trò HR_OFFICER"), before.getAllValues().get(1));
        assertTrue(after.getAllValues().get(1).contains("vai trò HR_MANAGER"), after.getAllValues().get(1));
        for (String text : after.getAllValues()) {
            assertFalse(text.contains("tam-thoi-1") || text.contains("mat-khau-moi") || text.contains(user.getPasswordHash()), text);
        }
    }
}
