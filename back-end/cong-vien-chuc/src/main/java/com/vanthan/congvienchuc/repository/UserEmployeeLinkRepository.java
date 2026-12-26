package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserEmployeeLinkRepository extends JpaRepository<UserEmployeeLink, Integer> {

    Optional<UserEmployeeLink> findByUserId(Integer userId);

    boolean existsByUserId(Integer userId);

    Optional<UserEmployeeLink> findByEmployeeId(Integer employeeId);
}
