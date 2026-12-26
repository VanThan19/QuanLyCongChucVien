package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import javax.crypto.Mac;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Tạo và kiểm tra JWT HS256. Khóa và thời hạn lấy từ application.properties.
 */
@Service
public class JwtService {

    private static final String PASSWORD_CLAIM = "pwd";

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long expirationMs) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        Date now = new Date();
        List<String> roles = user.getRoles().stream()
                .filter(Role::isActive)
                .map(Role::getRoleCode)
                .sorted()
                .toList();
        return Jwts.builder()
                .subject(user.getUsername())
                .claim("userId", user.getUserId())
                .claim("roles", roles)
                .claim(PASSWORD_CLAIM, passwordMark(user))
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    public long getExpirationSeconds() {
        return expirationMs / 1000;
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    /** Token cấp trước khi đổi hoặc đặt lại mật khẩu thì hết hiệu lực. */
    public boolean isTokenValid(String token, User user) {
        Claims claims = parseClaims(token);
        return user.getUsername().equalsIgnoreCase(claims.getSubject())
                && passwordMark(user).equals(claims.get(PASSWORD_CLAIM, String.class));
    }

    /** Dấu của mật khẩu hiện tại, đổi mật khẩu thì dấu đổi. Tính bằng khóa bí mật nên không dò ngược ra mật khẩu được. */
    private String passwordMark(User user) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            byte[] digest = mac.doFinal(String.valueOf(user.getPasswordHash()).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Không tạo được dấu mật khẩu cho token", ex);
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
