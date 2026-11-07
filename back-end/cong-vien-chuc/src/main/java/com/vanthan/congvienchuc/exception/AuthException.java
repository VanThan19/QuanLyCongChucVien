package com.vanthan.congvienchuc.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Lỗi đăng nhập: sai mật khẩu, tài khoản không tồn tại hoặc bị khóa.
 */
@Getter
public class AuthException extends RuntimeException {

    private final HttpStatus status;

    public AuthException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
