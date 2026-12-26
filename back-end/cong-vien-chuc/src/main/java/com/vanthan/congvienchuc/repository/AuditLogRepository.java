package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.AuditLog;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByEntityNameAndEntityIdOrderByCreatedAtDesc(String entityName, String entityId);
    Optional<AuditLog> findFirstByEntityNameAndEntityIdAndActionNameOrderByAuditLogIdDesc(
            String entityName, String entityId, String actionName);
}
