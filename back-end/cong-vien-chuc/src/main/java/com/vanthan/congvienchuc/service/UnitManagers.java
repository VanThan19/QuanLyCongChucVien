package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.User;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/** Mỗi đơn vị chỉ có một tài khoản Trưởng đơn vị đang hoạt động. */
final class UnitManagers {

    static final String ROLE = "UNIT_MANAGER";

    private UnitManagers() {
    }

    static boolean isManager(User user) {
        return user.getRoles() != null && user.getRoles().stream().anyMatch(role -> ROLE.equals(role.getRoleCode()));
    }

    /** Trưởng đơn vị đang hoạt động của đơn vị, không tính tài khoản {@code userId}. */
    static Optional<User> other(List<User> users, Integer unitId, Integer userId) {
        if (unitId == null) {
            return Optional.empty();
        }
        return users.stream()
                .filter(user -> !Objects.equals(user.getUserId(), userId))
                .filter(user -> user.isActive() && unitId.equals(user.getUnitId()) && isManager(user))
                .findFirst();
    }
}
