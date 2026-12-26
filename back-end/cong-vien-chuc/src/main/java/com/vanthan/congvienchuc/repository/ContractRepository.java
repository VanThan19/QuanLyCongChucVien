package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.Contract;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ContractRepository extends JpaRepository<Contract, Integer> {
    List<Contract> findByEmployeeIdOrderByEffectiveDateDesc(Integer employeeId);
    List<Contract> findByStatusOrderByEffectiveDateDesc(String status);
}
