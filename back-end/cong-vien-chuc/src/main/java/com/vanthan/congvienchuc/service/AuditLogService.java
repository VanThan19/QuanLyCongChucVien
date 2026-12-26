package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AuditLogDTO;
import com.vanthan.congvienchuc.entity.AuditLog;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AuditLogService {

    void logChange(Integer userId, String actionName, String entityName, String entityId, String oldData, String newData, String ipAddress);

    /** Ghi thao tác của người đang đăng nhập. */
    void logByCurrentUser(String actionName, String entityName, String entityId, String oldData, String newData);

    /** Dòng nhật ký mới nhất của một thao tác trên một đối tượng. */
    Optional<AuditLog> findLatest(String entityName, String entityId, String actionName);

    List<AuditLogDTO> getHistoryByEntity(String entityName, String entityId);

    Page<AuditLogDTO> getAllAuditLogs(Pageable pageable);
}
