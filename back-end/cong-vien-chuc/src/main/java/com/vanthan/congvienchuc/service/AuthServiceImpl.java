package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.LoginRequest;
import com.vanthan.congvienchuc.dto.LoginResponse;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.AuthException;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.JwtService;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthServiceImpl(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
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

        user.setLastLoginAt(LocalDateTime.now());
        List<String> roles = user.getRoles().stream()
                .filter(Role::isActive)
                .map(Role::getRoleCode)
                .sorted()
                .toList();

        return LoginResponse.builder()
                .accessToken(jwtService.generateToken(user))
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationSeconds())
                .userId(user.getUserId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .unitId(user.getUnitId())
                .mustChangePassword(user.isMustChangePassword())
                .roles(roles)
                .build();
    }

    @Override
    @Transactional
    public void changePassword(com.vanthan.congvienchuc.dto.ChangePasswordRequest request) {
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

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
    }
}
