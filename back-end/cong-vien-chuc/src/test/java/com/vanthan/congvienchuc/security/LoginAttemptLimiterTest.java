package com.vanthan.congvienchuc.security;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.vanthan.congvienchuc.exception.AuthException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class LoginAttemptLimiterTest {

    private static final class MovableClock extends Clock {
        private Instant now = Instant.parse("2026-12-26T00:00:00Z");

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MovableClock clock = new MovableClock();
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(clock);

    private void fail(String username, String ip, int times) {
        for (int i = 0; i < times; i++) {
            limiter.acquire(username, ip);
        }
    }

    @Test
    void locksAfterFiveFailuresThenOpensAgain() {
        fail("admin", "1.1.1.1", 5);

        AuthException blocked = assertThrows(AuthException.class, () -> limiter.acquire(" ADMIN ", "1.1.1.1"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, blocked.getStatus());
        assertDoesNotThrow(() -> limiter.acquire("admin", "2.2.2.2"));

        clock.now = clock.now.plus(Duration.ofMinutes(15));
        assertDoesNotThrow(() -> limiter.acquire("admin", "1.1.1.1"));
    }

    @Test
    void successClearsTheAccountCounter() {
        fail("admin", "1.1.1.1", 4);
        limiter.acquire("admin", "1.1.1.1");
        limiter.succeeded("admin", "1.1.1.1");

        assertDoesNotThrow(() -> fail("admin", "1.1.1.1", 5));
    }

    @Test
    void changingIpDoesNotGiveUnlimitedGuesses() {
        for (int i = 0; i < 20; i++) {
            limiter.acquire("admin", "10.0.0." + i);
        }

        assertThrows(AuthException.class, () -> limiter.acquire("admin", "10.0.1.1"));
    }

    @Test
    void oneIpCannotSprayManyAccounts() {
        for (int i = 0; i < 30; i++) {
            limiter.acquire("user" + i, "1.1.1.1");
        }

        assertThrows(AuthException.class, () -> limiter.acquire("another", "1.1.1.1"));
    }

    @Test
    void successDoesNotResetTheIpCounter() {
        for (int i = 0; i < 29; i++) {
            limiter.acquire("user" + i, "1.1.1.1");
        }
        limiter.acquire("own", "1.1.1.1");
        limiter.succeeded("own", "1.1.1.1");
        limiter.acquire("user29", "1.1.1.1");

        assertThrows(AuthException.class, () -> limiter.acquire("another", "1.1.1.1"));
    }
}
