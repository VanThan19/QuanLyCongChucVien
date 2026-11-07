package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.Unit;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UnitRepository extends JpaRepository<Unit, Integer> {
    List<Unit> findByIsActiveTrueOrderByUnitIdAsc();
}
