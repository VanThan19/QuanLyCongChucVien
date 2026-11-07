package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Thông tin yêu cầu bổ sung, cập nhật lý lịch viên chức.
 * Khớp bảng ProfileUpdateRequests trong CSDL.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "ProfileUpdateRequests",
        indexes = {
                @Index(name = "IX_ProfileUpdateRequests_Status", columnList = "RequestStatus"),
                @Index(name = "IX_ProfileUpdateRequests_EmployeeId", columnList = "EmployeeId")
        }
)
public class ProfileUpdateRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "RequestId")
    private Long requestId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "RequestedBy", nullable = false)
    private Integer requestedBy;

    @Column(name = "RequestTitle", nullable = false, length = 200)
    private String requestTitle;

    @Column(name = "RequestDescription", columnDefinition = "NVARCHAR(MAX)")
    private String requestDescription;

    @Column(name = "RequestedChanges", columnDefinition = "NVARCHAR(MAX)")
    private String requestedChanges;

    @Enumerated(EnumType.STRING)
    @Column(name = "RequestStatus", nullable = false, length = 30)
    private RequestStatus requestStatus;

    @Column(name = "ReviewedBy")
    private Integer reviewedBy;

    @Column(name = "ReviewedAt")
    private LocalDateTime reviewedAt;

    @Column(name = "ReviewComment", columnDefinition = "NVARCHAR(MAX)")
    private String reviewComment;

    @Column(name = "CreatedAt", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "UpdatedAt")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.requestStatus == null) {
            this.requestStatus = RequestStatus.PENDING;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
