package com.vanthan.congvienchuc.security;

import org.springframework.security.crypto.password.PasswordEncoder;

/** Lưu và so sánh mật khẩu đúng chuỗi người dùng nhập, không băm. */
public class PlainTextPasswordEncoder implements PasswordEncoder {

    @Override
    public String encode(CharSequence rawPassword) {
        return rawPassword == null ? "" : rawPassword.toString();
    }

    @Override
    public boolean matches(CharSequence rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        return rawPassword.toString().equals(storedPassword);
    }
}
