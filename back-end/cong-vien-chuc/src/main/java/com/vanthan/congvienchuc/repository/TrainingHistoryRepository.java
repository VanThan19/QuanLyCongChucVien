package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.TrainingHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TrainingHistoryRepository extends JpaRepository<TrainingHistory, Integer> {

    /**
     * Lấy danh sách quá trình đào tạo của cán bộ, sắp xếp theo ID tăng dần.
     */
    List<TrainingHistory> findByEmployeeIdOrderByTrainingIdAsc(Integer employeeId);

    List<TrainingHistory> findByEmployeeId(Integer employeeId);
}

