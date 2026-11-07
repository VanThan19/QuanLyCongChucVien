package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.StaffEvaluation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StaffEvaluationRepository extends JpaRepository<StaffEvaluation, Long> {

    List<StaffEvaluation> findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(Integer unitId, Integer evaluationYear);

    Optional<StaffEvaluation> findByEmployeeIdAndEvaluationYear(Integer employeeId, Integer evaluationYear);

    List<StaffEvaluation> findByEmployeeIdOrderByEvaluationYearDesc(Integer employeeId);
}
