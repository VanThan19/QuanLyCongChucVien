package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.WorkHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WorkHistoryRepository extends JpaRepository<WorkHistory, Integer> {

    /**
     * Lấy danh sách quá trình công tác của cán bộ, sắp xếp theo ID tăng dần.
     */
    List<WorkHistory> findByEmployeeIdOrderByWorkIdAsc(Integer employeeId);

    List<WorkHistory> findByEmployeeId(Integer employeeId);
}
