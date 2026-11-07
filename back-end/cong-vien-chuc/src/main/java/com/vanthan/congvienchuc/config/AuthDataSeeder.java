package com.vanthan.congvienchuc.config;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import java.util.HashSet;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tạo tài khoản mẫu khi username chưa có.
 * Mật khẩu được ghi thẳng vào cột PasswordHash.
 * admin / Admin@123 có vai trò ADMIN.
 * nhanvien / Nhanvien@123 có vai trò EMPLOYEE.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AuthDataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        seedUser("admin", "Admin@123", "Quản trị hệ thống", "admin@quanlycongchuc.local", "ADMIN");
        seedUser("nhanvien", "Nhanvien@123", "Cán bộ mẫu", "nhanvien@quanlycongchuc.local", "EMPLOYEE");
    }

    private void seedUser(String username, String rawPassword, String fullName, String email, String roleCode) {
        if (userRepository.findByUsernameWithRoles(username).isPresent()) {
            return;
        }
        Role role = roleRepository.findByRoleCode(roleCode)
                .orElseThrow(() -> new IllegalStateException("Thiếu vai trò " + roleCode + " trong bảng Roles"));
        User user = User.builder()
                .username(username)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .fullName(fullName)
                .email(email)
                .active(true)
                .mustChangePassword(false)
                .roles(new HashSet<>(Set.of(role)))
                .build();
        userRepository.save(user);
        log.info("Đã tạo tài khoản mẫu {}", username);
    }
}
