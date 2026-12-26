package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Nạp tài khoản và vai trò từ bảng Users mỗi lần xác thực token. */
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;

    @Override
    @Transactional(readOnly = true)
    public CustomUserDetails loadUserByUsername(String username) {
        User user = userRepository.findByUsernameWithRoles(username)
                .orElseThrow(() -> new UsernameNotFoundException("Tài khoản không tồn tại"));
        return new CustomUserDetails(user, employeeAccess.employeeIdOf(user) != null);
    }
}
