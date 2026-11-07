package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProfileUpdateRequestRepository extends JpaRepository<ProfileUpdateRequest, Long> {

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
    @org.springframework.data.jpa.repository.Query("SELECT r FROM ProfileUpdateRequest r WHERE r.employeeId IN (SELECT e.employeeId FROM EmployeeProfile e WHERE e.unitId = :unitId AND e.deleted = false) ORDER BY r.requestId DESC")
    List<ProfileUpdateRequest> findByUnitIdOrderByRequestIdDesc(@org.springframework.data.repository.query.Param("unitId") Integer unitId);

    /**
     * Lấy danh sách yêu cầu cập nhật hồ sơ theo trạng thái của các cán bộ thuộc một đơn vị.
     */
    @org.springframework.data.jpa.repository.Query("SELECT r FROM ProfileUpdateRequest r WHERE r.requestStatus = :status AND r.employeeId IN (SELECT e.employeeId FROM EmployeeProfile e WHERE e.unitId = :unitId AND e.deleted = false) ORDER BY r.requestId DESC")
    List<ProfileUpdateRequest> findByUnitIdAndRequestStatusOrderByRequestIdDesc(
            @org.springframework.data.repository.query.Param("unitId") Integer unitId,
            @org.springframework.data.repository.query.Param("status") RequestStatus status);
}
