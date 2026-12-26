package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ProfileUpdateRequestRepository extends JpaRepository<ProfileUpdateRequest, Long> {

    /** Đọc để xử lý: hai người cùng bấm duyệt thì người sau thấy yêu cầu đã được xử lý. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM ProfileUpdateRequest r WHERE r.requestId = :id")
    Optional<ProfileUpdateRequest> findByIdForUpdate(@Param("id") Long id);

    /**
     * Lấy danh sách yêu cầu của một cán bộ, sắp xếp mới nhất lên đầu.
     */
    List<ProfileUpdateRequest> findByEmployeeIdOrderByRequestIdDesc(Integer employeeId);

    /**
     * Lấy danh sách yêu cầu theo trạng thái (ví dụ PENDING để chờ duyệt).
     */
    List<ProfileUpdateRequest> findByRequestStatusOrderByRequestIdDesc(RequestStatus requestStatus);

    /**
     * Lấy toàn bộ danh sách yêu cầu.
     */
    List<ProfileUpdateRequest> findAllByOrderByRequestIdDesc();

    /**
     * Lấy danh sách yêu cầu cập nhật hồ sơ của các cán bộ thuộc một đơn vị.
     */
    @Query("SELECT r FROM ProfileUpdateRequest r WHERE r.employeeId IN (SELECT e.employeeId FROM EmployeeProfile e WHERE e.unitId = :unitId AND e.deleted = false) ORDER BY r.requestId DESC")
    List<ProfileUpdateRequest> findByUnitIdOrderByRequestIdDesc(@Param("unitId") Integer unitId);

    /**
     * Lấy danh sách yêu cầu cập nhật hồ sơ theo trạng thái của các cán bộ thuộc một đơn vị.
     */
    @Query("SELECT r FROM ProfileUpdateRequest r WHERE r.requestStatus = :status AND r.employeeId IN (SELECT e.employeeId FROM EmployeeProfile e WHERE e.unitId = :unitId AND e.deleted = false) ORDER BY r.requestId DESC")
    List<ProfileUpdateRequest> findByUnitIdAndRequestStatusOrderByRequestIdDesc(
            @Param("unitId") Integer unitId,
            @Param("status") RequestStatus status);
}
