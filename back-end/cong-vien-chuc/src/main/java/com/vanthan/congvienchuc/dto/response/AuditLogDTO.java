package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogDTO {
    private Long auditLogId;
    private Integer userId;
    private String userName;
    private String userFullName;
    private String actionName;
    private String entityName;
    private String entityId;
    private String oldData;
    private String newData;
    private String ipAddress;
    private LocalDateTime createdAt;
}
