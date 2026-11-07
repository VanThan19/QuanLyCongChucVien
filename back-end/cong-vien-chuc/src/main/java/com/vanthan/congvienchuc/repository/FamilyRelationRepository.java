package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.FamilyRelation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FamilyRelationRepository extends JpaRepository<FamilyRelation, Integer> {

    /**
     * Lấy danh sách quan hệ gia đình của một cán bộ, sắp xếp theo ID tăng dần.
     */
    List<FamilyRelation> findByEmployeeIdOrderByRelationIdAsc(Integer employeeId);

    List<FamilyRelation> findByEmployeeId(Integer employeeId);
}

