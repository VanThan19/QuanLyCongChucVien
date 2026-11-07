package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeProfileRepository
        extends JpaRepository<EmployeeProfile, Integer>, JpaSpecificationExecutor<EmployeeProfile> {

    /** Hồ sơ chưa xóa mềm. */
    @Query("""
            SELECT e FROM EmployeeProfile e
            WHERE e.employeeId = :id AND e.deleted = false
            """)
    Optional<EmployeeProfile> findActiveById(@Param("id") Integer id);

    Optional<EmployeeProfile> findByEmployeeCodeIgnoreCaseAndDeletedFalse(String employeeCode);

    Optional<EmployeeProfile> findByEmployeeCodeIgnoreCase(String employeeCode);

    /** Unique của bảng áp dụng cả hồ sơ đã xóa mềm, không phân biệt hoa thường. */
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(String employeeCode, Integer employeeId);

    java.util.List<EmployeeProfile> findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(Integer unitId);
}

