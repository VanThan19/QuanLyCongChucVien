package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "AuditLogs")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "AuditLogId")
    private Long auditLogId;

    @Column(name = "UserId")
    private Integer userId;

    @Column(name = "ActionName", nullable = false, length = 100)
    private String actionName; // CREATE, UPDATE, DELETE, APPROVE, REJECT

    @Column(name = "EntityName", length = 100)
    private String entityName; // EmployeeProfile, SalaryHistory, Contract, ...

    @Column(name = "EntityId", length = 100)
    private String entityId;

    @Column(name = "OldData", columnDefinition = "NVARCHAR(MAX)")
    private String oldData;

    @Column(name = "NewData", columnDefinition = "NVARCHAR(MAX)")
    private String newData;

    @Column(name = "IpAddress", length = 50)
    private String ipAddress;

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
