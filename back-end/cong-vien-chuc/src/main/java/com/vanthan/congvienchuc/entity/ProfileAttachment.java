package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Thông tin hồ sơ đính kèm, số hóa của cán bộ.
 * Khớp bảng ProfileAttachments trong CSDL.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "ProfileAttachments",
        indexes = {
                @Index(name = "IX_ProfileAttachments_EmployeeId", columnList = "EmployeeId")
        }
)
public class ProfileAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "AttachmentId")
    private Long attachmentId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "FileName", nullable = false, length = 255)
    private String fileName;

    @Column(name = "OriginalFileName", length = 255)
    private String originalFileName;

    @Column(name = "FileUrl", nullable = false, length = 1000)
    private String fileUrl;

    @Column(name = "FileType", length = 100)
    private String fileType;

    @Column(name = "FileSize")
    private Long fileSize;

    @Column(name = "Description", length = 500)
    private String description;

    @Column(name = "UploadedBy")
    private Integer uploadedBy;

    @Column(name = "UploadedAt", nullable = false, updatable = false)
    private LocalDateTime uploadedAt;

    @Column(name = "IsDeleted", nullable = false)
    private boolean isDeleted;

    @PrePersist
    protected void onCreate() {
        if (this.uploadedAt == null) {
            this.uploadedAt = LocalDateTime.now();
        }
    }
}
