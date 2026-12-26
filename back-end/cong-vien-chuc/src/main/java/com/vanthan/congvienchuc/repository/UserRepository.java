package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Integer> {

    /** Kèm vai trò để dựng quyền lúc đăng nhập và xác thực token. */
    @Query("""
            SELECT DISTINCT u FROM User u
            LEFT JOIN FETCH u.roles
            WHERE LOWER(u.username) = LOWER(:username)
            """)
    Optional<User> findByUsernameWithRoles(@Param("username") String username);

    /** Tài khoản đang hoạt động có vai trò trưởng đơn vị của một đơn vị. */
    @Query("""
            SELECT DISTINCT u FROM User u
            JOIN u.roles r
            WHERE u.unitId = :unitId AND u.active = true AND r.roleCode = 'UNIT_MANAGER'
            """)
    List<User> findActiveUnitManagers(@Param("unitId") Integer unitId);
}
