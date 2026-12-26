package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.request.LoginRequest;
import com.vanthan.congvienchuc.dto.response.LoginResponse;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.AuthException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.JwtService;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.vanthan.congvienchuc.dto.request.ChangePasswordRequest;
import com.vanthan.congvienchuc.dto.response.UserSummaryDTO;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.HybridPasswordEncoder;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UnitRepository unitRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthServiceImpl(
            UserRepository userRepository,
            UnitRepository unitRepository,
            UserEmployeeLinkRepository userEmployeeLinkRepository,
            EmployeeProfileRepository employeeProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.unitRepository = unitRepository;
        this.userEmployeeLinkRepository = userEmployeeLinkRepository;
        this.employeeProfileRepository = employeeProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    private Integer resolveEmployeeId(User user) {
        if (user == null) return null;
        return userEmployeeLinkRepository.findByUserId(user.getUserId())
                .map(UserEmployeeLink::getEmployeeId)
                .orElseGet(() -> employeeProfileRepository
                        .findByEmployeeCodeIgnoreCaseAndDeletedFalse(user.getUsername())
                        .map(EmployeeProfile::getEmployeeId)
                        .orElse(null));
    }

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request) {
        String username = request.getUsername().trim();
        User user = userRepository.findByUsernameWithRoles(username)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Tài khoản không tồn tại"));

        if (!user.isActive()) {
            throw new AuthException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa");
        }
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Mật khẩu không đúng");
        }

        if (!HybridPasswordEncoder.isBcryptHash(user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }

        LocalDateTime previousLogin = user.getLastLoginAt();
        user.setLastLoginAt(LocalDateTime.now());
        return sessionOf(user, previousLogin != null ? previousLogin : user.getLastLoginAt());
    }

    private LoginResponse sessionOf(User user, LocalDateTime lastLoginAt) {
        Integer employeeId = resolveEmployeeId(user);
        List<String> roles = new CustomUserDetails(user, employeeId != null).getRoleCodes();

        return LoginResponse.builder()
                .accessToken(jwtService.generateToken(user))
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationSeconds())
                .userId(user.getUserId())
                .employeeId(employeeId)
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .unitId(user.getUnitId())
                .mustChangePassword(user.isMustChangePassword())
                .roles(roles)
                .createdAt(user.getCreatedAt())
                .lastLoginAt(lastLoginAt)
                .active(user.isActive())
                .build();
    }

    @Override
    @Transactional
    public LoginResponse changePassword(ChangePasswordRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof CustomUserDetails currentUser)) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Bạn chưa đăng nhập hoặc token không hợp lệ");
        }
        User user = userRepository.findById(currentUser.getUser().getUserId())
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Người dùng không tồn tại"));

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("Mật khẩu xác nhận không khớp với mật khẩu mới");
        }

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không chính xác");
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
        // Mọi token cũ hết hiệu lực, người vừa đổi nhận token mới để làm việc tiếp
        return sessionOf(user, user.getLastLoginAt());
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummaryDTO getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof CustomUserDetails currentUser)) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Bạn chưa đăng nhập hoặc token không hợp lệ");
        }
        User user = userRepository.findByUsernameWithRoles(currentUser.getUser().getUsername())
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Người dùng không tồn tại"));

        String unitName = null;
        if (user.getUnitId() != null) {
            unitName = unitRepository.findById(user.getUnitId())
                    .map(Unit::getUnitName)
                    .orElse(null);
        }

        Integer employeeId = resolveEmployeeId(user);
        List<String> roleCodes = new CustomUserDetails(user, employeeId != null).getRoleCodes();

        List<String> roleNames = user.getRoles().stream()
                .filter(Role::isActive)
                .map(Role::getRoleName)
                .sorted()
                .toList();

        return UserSummaryDTO.builder()
                .userId(user.getUserId())
                .employeeId(employeeId)
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .unitId(user.getUnitId())
                .unitName(unitName)
                .active(user.isActive())
                .mustChangePassword(user.isMustChangePassword())
                .lastLoginAt(user.getLastLoginAt())
                .createdAt(user.getCreatedAt())
                .roleCodes(roleCodes)
                .roleNames(roleNames)
                .build();
    }
}
