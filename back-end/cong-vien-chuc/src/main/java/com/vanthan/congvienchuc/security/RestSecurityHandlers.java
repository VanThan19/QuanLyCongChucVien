package com.vanthan.congvienchuc.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

/** Trả JSON khi thiếu token hoặc đúng đăng nhập nhưng sai vai trò. */
@Component
public class RestSecurityHandlers implements AuthenticationEntryPoint, AccessDeniedHandler {

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException) throws IOException {
        write(response, HttpStatus.UNAUTHORIZED, "Chưa xác thực",
                "Bạn chưa đăng nhập hoặc token không hợp lệ");
    }

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException {
        write(response, HttpStatus.FORBIDDEN, "Không có quyền",
                "Bạn không có quyền thực hiện thao tác này");
    }

    /** Đăng nhập bằng mật khẩu được cấp thì phải đổi trước khi làm việc khác. */
    void requirePasswordChange(HttpServletResponse response) throws IOException {
        write(response, HttpStatus.FORBIDDEN, "Cần đổi mật khẩu",
                "Bạn đang dùng mật khẩu do quản trị viên cấp. Hãy đổi mật khẩu trước khi sử dụng hệ thống");
    }

    private void write(HttpServletResponse response, HttpStatus status, String title, String detail)
            throws IOException {
        response.setStatus(status.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.getWriter().write("""
                {"status":%d,"title":"%s","detail":"%s"}
                """.formatted(status.value(), title, detail).trim());
    }
}
