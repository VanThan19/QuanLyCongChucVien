package com.vanthan.congvienchuc.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.vanthan.congvienchuc.config.AuthDataSeeder;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.HybridPasswordEncoder;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Khởi động backend thì mật khẩu còn lưu chữ thường được băm, người dùng vẫn đăng nhập bằng mật khẩu cũ. */
@ExtendWith(MockitoExtension.class)
class PlainPasswordUpgradeTest {

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    private final HybridPasswordEncoder encoder = new HybridPasswordEncoder();
    private AuthDataSeeder seeder;

    @BeforeEach
    void setUp() {
        seeder = new AuthDataSeeder(userRepository, roleRepository, encoder);
        when(userRepository.findByUsernameWithRoles(anyString())).thenReturn(Optional.of(new User()));
    }

    private User user(String username, String stored) {
        return User.builder().username(username).passwordHash(stored).mustChangePassword(false).build();
    }

    @Test
    @DisplayName("Chỉ băm mật khẩu chữ thường, chạy lại lần nữa không đổi gì")
    void hashesOnlyPlainPasswords() {
        String existingHash = encoder.encode("da-bam");
        User plain = user("a", "mat-khau-cu");
        User hashed = user("b", existingHash);
        User empty = user("c", " ");
        when(userRepository.findAll()).thenReturn(List.of(plain, hashed, empty));

        seeder.run();

        assertTrue(HybridPasswordEncoder.isBcryptHash(plain.getPasswordHash()));
        assertTrue(encoder.matches("mat-khau-cu", plain.getPasswordHash()));
        assertEquals(existingHash, hashed.getPasswordHash());
        assertEquals(" ", empty.getPasswordHash());
        verify(userRepository).saveAll(List.of(plain));

        String afterFirstRun = plain.getPasswordHash();
        seeder.run();
        assertEquals(afterFirstRun, plain.getPasswordHash());
    }

    @Test
    @DisplayName("Không còn mật khẩu chữ thường thì không ghi gì")
    void nothingToDo() {
        when(userRepository.findAll()).thenReturn(List.of(user("b", encoder.encode("x"))));
        seeder.run();
        verify(userRepository, never()).saveAll(any());
    }
}
