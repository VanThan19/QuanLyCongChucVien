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
 * Thông tin chứng chỉ/trình độ ngoại ngữ của cán bộ. Khớp bảng ForeignLanguages trong CSDL.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "ForeignLanguages",
        indexes = {
                @Index(name = "IX_ForeignLanguages_EmployeeId", columnList = "EmployeeId")
        }
)
public class ForeignLanguage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "LanguageId")
    private Integer languageId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "Language", nullable = false, length = 100)
    private String language;

    @Column(name = "Level", nullable = false, length = 50)
    private String level;

    @Column(name = "Issuer", nullable = false, length = 255)
    private String issuer;

    @Column(name = "IssueYear", nullable = false)
    private Integer year;

    @Column(name = "CreatedAt", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
