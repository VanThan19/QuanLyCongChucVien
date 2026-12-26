package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.exception.AuthException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Chặn dò mật khẩu ở phía máy chủ. Lượt thử được tính TRƯỚC khi kiểm tra mật khẩu để nhiều yêu cầu
 * gửi cùng lúc không lọt qua giới hạn. Bộ đếm nằm trong bộ nhớ: khởi động lại máy chủ là xóa hết,
 * và chạy nhiều máy chủ thì mỗi máy đếm riêng.
 */
@Component
public class LoginAttemptLimiter {

    /** Một tài khoản từ một địa chỉ IP. */
    static final int MAX_PER_ACCOUNT_AND_IP = 5;
    /** Một tài khoản từ mọi địa chỉ IP, chặn việc đổi IP để dò tiếp. */
    static final int MAX_PER_ACCOUNT = 20;
    /** Một địa chỉ IP, chặn việc thử một mật khẩu trên nhiều tài khoản. */
    static final int MAX_PER_IP = 30;
    static final Duration LOCK_TIME = Duration.ofMinutes(15);
    private static final int CLEANUP_THRESHOLD = 10_000;

    private record Counter(int attempts, Instant expiresAt) {
    }

    private final Map<String, Counter> counters = new HashMap<>();
    private final Clock clock;

    public LoginAttemptLimiter() {
        this(Clock.systemUTC());
    }

    LoginAttemptLimiter(Clock clock) {
        this.clock = clock;
    }

    /** Ghi nhận một lượt thử, ném lỗi 429 nếu đã vượt giới hạn. */
    public synchronized void acquire(String username, String ip) {
        Instant now = clock.instant();
        if (counters.size() > CLEANUP_THRESHOLD) {
            counters.values().removeIf(counter -> !counter.expiresAt().isAfter(now));
        }
        String account = normalize(username);
        rejectIfFull(pairKey(account, ip), MAX_PER_ACCOUNT_AND_IP, now);
        rejectIfFull(accountKey(account), MAX_PER_ACCOUNT, now);
        rejectIfFull(ipKey(ip), MAX_PER_IP, now);
        count(pairKey(account, ip), MAX_PER_ACCOUNT_AND_IP, now);
        count(accountKey(account), MAX_PER_ACCOUNT, now);
        count(ipKey(ip), MAX_PER_IP, now);
    }

    /** Đăng nhập đúng: xóa bộ đếm của tài khoản, còn IP chỉ được trả lại đúng lượt vừa dùng. */
    public synchronized void succeeded(String username, String ip) {
        String account = normalize(username);
        counters.remove(pairKey(account, ip));
        counters.remove(accountKey(account));
        counters.computeIfPresent(ipKey(ip), (key, counter) -> counter.attempts() <= 1
                ? null
                : new Counter(counter.attempts() - 1, counter.expiresAt()));
    }

    private void rejectIfFull(String key, int limit, Instant now) {
        Counter counter = counters.get(key);
        if (counter != null && counter.attempts() >= limit && counter.expiresAt().isAfter(now)) {
            long minutes = Math.max(1, (Duration.between(now, counter.expiresAt()).toSeconds() + 59) / 60);
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau " + minutes + " phút");
        }
    }

    private void count(String key, int limit, Instant now) {
        Counter old = counters.get(key);
        boolean expired = old == null || !old.expiresAt().isAfter(now);
        int attempts = expired ? 1 : old.attempts() + 1;
        // Thời gian khóa tính từ lượt chạm ngưỡng; các lượt bị từ chối sau đó không kéo dài thêm
        Instant expiresAt = expired || attempts == limit ? now.plus(LOCK_TIME) : old.expiresAt();
        counters.put(key, new Counter(attempts, expiresAt));
    }

    private static String normalize(String username) {
        return username.trim().toLowerCase(Locale.ROOT);
    }

    private static String pairKey(String account, String ip) {
        return "pair:" + ip + "|" + account;
    }

    private static String accountKey(String account) {
        return "account:" + account;
    }

    private static String ipKey(String ip) {
        return "ip:" + ip;
    }
}
