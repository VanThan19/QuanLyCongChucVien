package com.vanthan.congvienchuc.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Băm mật khẩu mới bằng BCrypt chuẩn; vẫn hỗ trợ so khớp mật khẩu chữ thường
 * từ dữ liệu seed cũ để tự động nâng cấp lên BCrypt khi đăng nhập.
 */
public class HybridPasswordEncoder implements PasswordEncoder {

    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    @Override
    public String encode(CharSequence rawPassword) {
        return rawPassword == null ? "" : bcrypt.encode(rawPassword);
    }

    @Override
    public boolean matches(CharSequence rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (isBcryptHash(storedPassword)) {
            return bcrypt.matches(rawPassword, storedPassword);
        }
        return rawPassword.toString().equals(storedPassword);
    }

    public static boolean isBcryptHash(String hash) {
        return hash != null && (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$"));
    }
}
