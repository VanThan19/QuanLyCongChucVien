package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import java.util.Collection;
import java.util.List;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Bọc User thành UserDetails. Mã vai trò được thêm tiền tố ROLE_ để dùng hasRole.
 */
@Getter
public class CustomUserDetails implements UserDetails {

    private final User user;

    public CustomUserDetails(User user) {
        this.user = user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return user.getRoles().stream()
                .filter(Role::isActive)
                .map(role -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + role.getRoleCode()))
                .toList();
    }

    @Override
    public String getPassword() {
        return user.getPasswordHash();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override
    public boolean isEnabled() {
        return user.isActive();
    }

    public List<String> getRoleCodes() {
        return user.getRoles().stream()
                .filter(Role::isActive)
                .map(Role::getRoleCode)
                .sorted()
                .toList();
    }
}
