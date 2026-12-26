package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.SalaryHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SalaryHistoryRepository extends JpaRepository<SalaryHistory, Integer> {

    List<SalaryHistory> findByEmployeeIdOrderByMonthYearDesc(Integer employeeId);

    List<SalaryHistory> findAllByOrderByMonthYearDesc();
}
