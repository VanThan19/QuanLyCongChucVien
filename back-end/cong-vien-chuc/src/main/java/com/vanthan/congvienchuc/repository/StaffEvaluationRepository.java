package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.StaffEvaluation;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StaffEvaluationRepository extends JpaRepository<StaffEvaluation, Long> {

    List<StaffEvaluation> findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(Integer unitId, Integer evaluationYear);

    /** Tìm theo cán bộ để thấy cả kết quả do đơn vị cũ lập trước khi điều chuyển. */
    List<StaffEvaluation> findByEmployeeIdInAndEvaluationYear(Collection<Integer> employeeIds, Integer evaluationYear);

    List<StaffEvaluation> findByEmployeeIdOrderByEvaluationYearDesc(Integer employeeId);
}
