package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.request.LoginRequest;
import com.vanthan.congvienchuc.dto.response.LoginResponse;
import com.vanthan.congvienchuc.security.LoginAttemptLimiter;
import com.vanthan.congvienchuc.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.vanthan.congvienchuc.dto.request.ChangePasswordRequest;
import com.vanthan.congvienchuc.dto.response.UserSummaryDTO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Xác thực", description = "Đăng nhập và cấp JWT")
public class AuthController {

    private final AuthService authService;
    private final LoginAttemptLimiter loginAttemptLimiter;

    @PostMapping("/login")
    @Operation(summary = "Đăng nhập, trả về JWT và vai trò")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        String ip = httpRequest.getRemoteAddr();
        loginAttemptLimiter.acquire(request.getUsername(), ip);
        LoginResponse response = authService.login(request);
        loginAttemptLimiter.succeeded(request.getUsername(), ip);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    @Operation(summary = "Lấy thông tin tài khoản người dùng hiện tại")
    public ResponseEntity<UserSummaryDTO> getCurrentUser() {
        return ResponseEntity.ok(authService.getCurrentUser());
    }

    @PutMapping("/change-password")
    @Operation(summary = "Đổi mật khẩu người dùng hiện tại, trả về JWT mới thay cho các JWT cũ")
    public ResponseEntity<LoginResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        return ResponseEntity.ok(authService.changePassword(request));
    }
}
