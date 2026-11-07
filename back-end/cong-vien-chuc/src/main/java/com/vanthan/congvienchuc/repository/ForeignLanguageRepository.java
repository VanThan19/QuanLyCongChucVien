package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.ForeignLanguage;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ForeignLanguageRepository extends JpaRepository<ForeignLanguage, Integer> {

    /**
     * Lấy danh sách chứng chỉ ngoại ngữ của cán bộ, sắp xếp theo ID tăng dần.
     */
    List<ForeignLanguage> findByEmployeeIdOrderByLanguageIdAsc(Integer employeeId);

    List<ForeignLanguage> findByEmployeeId(Integer employeeId);
}
