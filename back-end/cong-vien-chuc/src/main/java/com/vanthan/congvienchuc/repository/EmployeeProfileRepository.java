package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeProfileRepository
        extends JpaRepository<EmployeeProfile, Integer>, JpaSpecificationExecutor<EmployeeProfile> {

    List<EmployeeProfile> findByLeaveTypeIsNotNullAndDeletedTrueOrderByLeaveDateDesc();

    /** Hồ sơ chưa xóa mềm. */
    @Query("""
            SELECT e FROM EmployeeProfile e
            WHERE e.employeeId = :id AND e.deleted = false
            """)
    Optional<EmployeeProfile> findActiveById(@Param("id") Integer id);

    /** Đọc để sửa: người lưu sau phải chờ người lưu trước xong rồi mới đọc được nội dung mới nhất. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT e FROM EmployeeProfile e
            WHERE e.employeeId = :id AND e.deleted = false
            """)
    Optional<EmployeeProfile> findActiveByIdForUpdate(@Param("id") Integer id);

    /** Hồ sơ chưa nối với tài khoản nào, tìm theo mã cán bộ hoặc họ tên (chữ thường). */
    @Query("""
            SELECT e FROM EmployeeProfile e
            WHERE e.deleted = false
              AND (LOCATE(:keyword, LOWER(e.employeeCode)) > 0 OR LOCATE(:keyword, LOWER(e.birthName)) > 0)
              AND NOT EXISTS (SELECT l.userId FROM UserEmployeeLink l WHERE l.employeeId = e.employeeId)
            ORDER BY e.birthName, e.employeeCode
            """)
    List<EmployeeProfile> searchUnlinked(@Param("keyword") String keyword, Pageable pageable);

    Optional<EmployeeProfile> findByEmployeeCodeIgnoreCaseAndDeletedFalse(String employeeCode);

    Optional<EmployeeProfile> findByEmployeeCodeIgnoreCase(String employeeCode);

    /** Unique của bảng áp dụng cả hồ sơ đã xóa mềm, không phân biệt hoa thường. */
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmployeeCodeIgnoreCaseAndEmployeeIdNot(String employeeCode, Integer employeeId);

    List<EmployeeProfile> findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(Integer unitId);

    @org.springframework.data.jpa.repository.Modifying
    @Query("""
            UPDATE EmployeeProfile e
            SET e.editWindowUntil = :until,
                e.editUnlockedBy = :unlockedBy,
                e.editUnlockReason = :reason
            WHERE e.employeeId IN :ids AND e.deleted = false
            """)
    int bulkUnlockByIds(
            @Param("ids") List<Integer> ids,
            @Param("until") java.time.LocalDateTime until,
            @Param("unlockedBy") Integer unlockedBy,
            @Param("reason") String reason);

    @org.springframework.data.jpa.repository.Modifying
    @Query("""
            UPDATE EmployeeProfile e
            SET e.editWindowUntil = null,
                e.editUnlockedBy = null,
                e.editUnlockReason = null
            WHERE e.employeeId IN :ids AND e.deleted = false
            """)
    int bulkLockByIds(@Param("ids") List<Integer> ids);
}

