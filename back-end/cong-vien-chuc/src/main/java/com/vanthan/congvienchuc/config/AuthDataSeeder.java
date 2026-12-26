package com.vanthan.congvienchuc.config;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.HybridPasswordEncoder;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Mỗi lần khởi động: băm các mật khẩu còn lưu dạng chữ thường, rồi tạo tài khoản mẫu khi username chưa có.
 * Mật khẩu được băm trước khi lưu vào cột PasswordHash.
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
        hashPlainPasswords();
        seedUser("admin", "Admin@123", "Quản trị hệ thống", "admin@quanlycongchuc.local", "ADMIN");
        seedUser("nhanvien", "Nhanvien@123", "Cán bộ mẫu", "nhanvien@quanlycongchuc.local", "EMPLOYEE");
    }

    /** Tài khoản thêm thẳng bằng SQL lưu mật khẩu chữ thường. Băm lại thì người dùng vẫn đăng nhập bằng mật khẩu cũ. */
    private void hashPlainPasswords() {
        List<User> plain = userRepository.findAll().stream()
                .filter(user -> user.getPasswordHash() != null && !user.getPasswordHash().isBlank())
                .filter(user -> !HybridPasswordEncoder.isBcryptHash(user.getPasswordHash()))
                .toList();
        if (plain.isEmpty()) {
            return;
        }
        plain.forEach(user -> user.setPasswordHash(passwordEncoder.encode(user.getPasswordHash())));
        userRepository.saveAll(plain);
        log.info("Đã băm mật khẩu của {} tài khoản còn lưu dạng chữ thường", plain.size());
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
