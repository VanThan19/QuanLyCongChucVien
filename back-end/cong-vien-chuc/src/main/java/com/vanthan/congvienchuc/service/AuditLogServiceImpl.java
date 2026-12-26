package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AuditLogDTO;
import com.vanthan.congvienchuc.entity.AuditLog;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.AuditLogRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;

    @Override
    @Transactional
    public void logChange(Integer userId, String actionName, String entityName, String entityId, String oldData, String newData, String ipAddress) {
        AuditLog log = AuditLog.builder()
                .userId(userId)
                .actionName(actionName)
                .entityName(entityName)
                .entityId(entityId)
                .oldData(oldData)
                .newData(newData)
                .ipAddress(ipAddress)
                .createdAt(LocalDateTime.now())
                .build();
        auditLogRepository.save(log);
    }

    @Override
    @Transactional
    public void logByCurrentUser(String actionName, String entityName, String entityId, String oldData, String newData) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Integer userId = auth != null && auth.getPrincipal() instanceof CustomUserDetails user
                ? user.getUser().getUserId() : null;
        logChange(userId, actionName, entityName, entityId, oldData, newData, null);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<AuditLog> findLatest(String entityName, String entityId, String actionName) {
        return auditLogRepository.findFirstByEntityNameAndEntityIdAndActionNameOrderByAuditLogIdDesc(
                entityName, entityId, actionName);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogDTO> getHistoryByEntity(String entityName, String entityId) {
        requireHistoryAccess(entityName, entityId);
        Map<Integer, User> userMap = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getUserId, u -> u, (a, b) -> a));

        return auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc(entityName, entityId)
                .stream()
                .map(log -> mapToDTO(log, userMap))
                .collect(Collectors.toList());
    }

    /** Phòng TCCB xem mọi nhật ký, người khác chỉ xem nhật ký của hồ sơ mà mình được xem. */
    private void requireHistoryAccess(String entityName, String entityId) {
        if (employeeAccess.isStaff(employeeAccess.requireUser())) {
            return;
        }
        boolean profileId = "EmployeeProfile".equalsIgnoreCase(entityName) && entityId.matches("\\d{1,9}");
        if (!profileId || !employeeAccess.canView(Integer.valueOf(entityId))) {
            throw new ForbiddenException("Bạn không có quyền xem nhật ký thay đổi của thực thể này");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditLogDTO> getAllAuditLogs(Pageable pageable) {
        Map<Integer, User> userMap = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getUserId, u -> u, (a, b) -> a));

        return auditLogRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(log -> mapToDTO(log, userMap));
    }

    private AuditLogDTO mapToDTO(AuditLog log, Map<Integer, User> userMap) {
        User user = log.getUserId() != null ? userMap.get(log.getUserId()) : null;
        return AuditLogDTO.builder()
                .auditLogId(log.getAuditLogId())
                .userId(log.getUserId())
                .userName(user != null ? user.getUsername() : null)
                .userFullName(user != null ? user.getFullName() : "Hệ thống")
                .actionName(log.getActionName())
                .entityName(log.getEntityName())
                .entityId(log.getEntityId())
                .oldData(log.getOldData())
                .newData(log.getNewData())
                .ipAddress(log.getIpAddress())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
