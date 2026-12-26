package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.User;
import java.util.Collection;
import java.util.List;
import java.util.stream.Stream;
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

    /** Người có hồ sơ cán bộ thì dù giữ vai trò nào cũng là cán bộ đối với hồ sơ của chính mình. */
    private final boolean hasProfile;

    public CustomUserDetails(User user) {
        this(user, false);
    }

    public CustomUserDetails(User user, boolean hasProfile) {
        this.user = user;
        this.hasProfile = hasProfile;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return getRoleCodes().stream()
                .map(code -> (GrantedAuthority) new SimpleGrantedAuthority("ROLE_" + code))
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
        return Stream.concat(
                        user.getRoles().stream().filter(Role::isActive).map(Role::getRoleCode),
                        hasProfile ? Stream.of("EMPLOYEE") : Stream.empty())
                .distinct()
                .sorted()
                .toList();
    }
}
