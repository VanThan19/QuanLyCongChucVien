package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.dto.request.ChangePasswordRequest;
import com.vanthan.congvienchuc.dto.request.CreateUserRequest;
import com.vanthan.congvienchuc.dto.request.ResetPasswordRequest;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.CustomUserDetailsService;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import com.vanthan.congvienchuc.security.HybridPasswordEncoder;
import com.vanthan.congvienchuc.security.JwtAuthenticationFilter;
import com.vanthan.congvienchuc.security.JwtService;
import com.vanthan.congvienchuc.security.RestSecurityHandlers;
import jakarta.validation.Validation;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** Mật khẩu admin cấp phải được băm và cán bộ phải đổi ở lần đăng nhập đầu. */
@ExtendWith(MockitoExtension.class)
class AccountPasswordTest {

    private static final String TEMPORARY = "tam-thoi-1";

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private UnitRepository unitRepository;
    @Mock private EmployeeProfileRepository profileRepository;
    @Mock private UserEmployeeLinkRepository linkRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private CustomUserDetailsService userDetailsService;
    private final HybridPasswordEncoder encoder = new HybridPasswordEncoder();
    private final JwtService jwtService = new JwtService("khoa-chi-dung-trong-test-khong-phai-khoa-that", 3_600_000);
    private AdminServiceImpl adminService;
    private AuthServiceImpl authService;
    private User user;

    @BeforeEach
    void setUp() {
        adminService = new AdminServiceImpl(
                userRepository, roleRepository, unitRepository, profileRepository, linkRepository, encoder,
                new EmployeeAccess(linkRepository, profileRepository), auditLogService);
        authService = new AuthServiceImpl(
                userRepository, unitRepository, linkRepository, profileRepository, encoder, jwtService);
        user = User.builder().userId(3).username("cb3").fullName("CB 3").active(true).mustChangePassword(false)
                .roles(Set.of(Role.builder().roleId(1).roleCode("EMPLOYEE").roleName("Cán bộ").active(true).build())).build();
        lenient().when(userRepository.findById(3)).thenReturn(Optional.of(user));
        lenient().when(userRepository.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void assertHashedAndTemporary(User saved) {
        assertTrue(HybridPasswordEncoder.isBcryptHash(saved.getPasswordHash()));
        assertTrue(encoder.matches(TEMPORARY, saved.getPasswordHash()));
        assertTrue(saved.isMustChangePassword());
    }

    @Test
    @DisplayName("Tạo tài khoản: mật khẩu được băm và phải đổi khi đăng nhập")
    void createUser() {
        adminService.createUser(CreateUserRequest.builder()
                .username("cb4").password(TEMPORARY).fullName("CB 4").build());
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertHashedAndTemporary(captor.getValue());
    }

    @Test
    @DisplayName("Đặt lại mật khẩu: mật khẩu được băm và phải đổi khi đăng nhập")
    void resetPassword() {
        adminService.resetPassword(3, new ResetPasswordRequest(TEMPORARY));
        assertHashedAndTemporary(user);
    }

    @Test
    @DisplayName("Đổi mật khẩu: không được dùng lại mật khẩu cũ, đổi xong thì hết bị yêu cầu đổi")
    void changePassword() {
        adminService.resetPassword(3, new ResetPasswordRequest(TEMPORARY));
        CustomUserDetails details = new CustomUserDetails(user);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(details, null));

        ChangePasswordRequest same = new ChangePasswordRequest(TEMPORARY, TEMPORARY, TEMPORARY);
        assertThrows(IllegalArgumentException.class, () -> authService.changePassword(same));
        assertTrue(user.isMustChangePassword());

        String oldToken = jwtService.generateToken(user);
        assertTrue(jwtService.isTokenValid(oldToken, user));
        String newToken = authService.changePassword(new ChangePasswordRequest(TEMPORARY, "moi-hoan-toan", "moi-hoan-toan")).getAccessToken();
        assertFalse(jwtService.isTokenValid(oldToken, user), "Đổi mật khẩu thì phiên cũ hết hiệu lực");
        assertTrue(jwtService.isTokenValid(newToken, user), "Người vừa đổi dùng tiếp bằng phiên mới");
        assertFalse(user.isMustChangePassword());
        assertTrue(encoder.matches("moi-hoan-toan", user.getPasswordHash()));
    }

    private MockHttpServletResponse call(String token, String path, AtomicBoolean reachedApi) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.addHeader("Authorization", "Bearer " + token);
        MockHttpServletResponse response = new MockHttpServletResponse();
        new JwtAuthenticationFilter(jwtService, userDetailsService, new RestSecurityHandlers())
                .doFilter(request, response, (req, res) ->
                        reachedApi.set(SecurityContextHolder.getContext().getAuthentication() != null));
        SecurityContextHolder.clearContext();
        return response;
    }

    @Test
    @DisplayName("Admin đặt lại mật khẩu: phiên cũ bị ngắt, mật khẩu tạm chỉ dùng được để đổi mật khẩu")
    void temporaryPassword_onlyChangesPassword() throws Exception {
        user.setPasswordHash(encoder.encode("mat-khau-cu"));
        when(userDetailsService.loadUserByUsername("cb3")).thenReturn(new CustomUserDetails(user));
        AtomicBoolean reachedApi = new AtomicBoolean();
        String oldToken = jwtService.generateToken(user);
        call(oldToken, "/api/employees/1", reachedApi);
        assertTrue(reachedApi.get());

        adminService.resetPassword(3, new ResetPasswordRequest(TEMPORARY));
        call(oldToken, "/api/employees/1", reachedApi);
        assertFalse(reachedApi.get(), "Phiên cũ không còn được nhận là đã đăng nhập");

        String temporaryToken = jwtService.generateToken(user);
        MockHttpServletResponse blocked = call(temporaryToken, "/api/employees/1", reachedApi);
        assertFalse(reachedApi.get());
        assertEquals(403, blocked.getStatus());
        assertTrue(blocked.getContentAsString().contains("Hãy đổi mật khẩu"));
        call(temporaryToken, "/api/auth/change-password", reachedApi);
        assertTrue(reachedApi.get());
    }

    @Test
    @DisplayName("Mật khẩu admin cấp phải từ 6 ký tự")
    void minimumLength() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertEquals(1, validator.validate(new ResetPasswordRequest("12345")).size());
            assertTrue(validator.validate(new ResetPasswordRequest(TEMPORARY)).isEmpty());
        }
    }
}
