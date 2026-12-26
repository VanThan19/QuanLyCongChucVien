package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface DisciplineAndRewardRepository extends JpaRepository<DisciplineAndReward, Integer> {

    List<DisciplineAndReward> findByEmployeeIdOrderByEffectiveDateDesc(Integer employeeId);

    List<DisciplineAndReward> findByRecordTypeOrderByEffectiveDateDesc(String recordType);

    @Query("SELECT d FROM DisciplineAndReward d WHERE d.employeeId = :employeeId " +
           "AND d.recordType = 'DISCIPLINE' " +
           "AND (d.expirationDate IS NULL OR d.expirationDate >= :currentDate)")
    List<DisciplineAndReward> findActiveDisciplinesByEmployeeId(
            @Param("employeeId") Integer employeeId,
            @Param("currentDate") LocalDate currentDate);

    /** Kỷ luật ảnh hưởng tới xếp loại của một năm: quyết định trong năm đó, dù nay đã hết hạn, hoặc có từ trước và còn hiệu lực. */
    @Query("SELECT d FROM DisciplineAndReward d WHERE d.employeeId = :employeeId " +
           "AND d.recordType = 'DISCIPLINE' " +
           "AND (d.decisionDate BETWEEN :yearStart AND :yearEnd " +
           "OR d.effectiveDate BETWEEN :yearStart AND :yearEnd " +
           "OR (d.effectiveDate < :yearStart AND (d.expirationDate IS NULL OR d.expirationDate >= :currentDate)))")
    List<DisciplineAndReward> findDisciplinesAffectingYear(
            @Param("employeeId") Integer employeeId,
            @Param("yearStart") LocalDate yearStart,
            @Param("yearEnd") LocalDate yearEnd,
            @Param("currentDate") LocalDate currentDate);
}
