package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.PositionHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PositionHistoryRepository extends JpaRepository<PositionHistory, Integer> {

    /**
     * Lấy danh sách lịch sử chức vụ của cán bộ, sắp xếp theo ID tăng dần.
     */
    List<PositionHistory> findByEmployeeIdOrderByPositionHistoryIdAsc(Integer employeeId);

    List<PositionHistory> findByEmployeeId(Integer employeeId);
}
