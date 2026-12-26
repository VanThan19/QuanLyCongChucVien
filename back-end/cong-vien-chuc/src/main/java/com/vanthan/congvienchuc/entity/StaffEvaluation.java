package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "StaffEvaluations", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"EmployeeId", "EvaluationYear"})
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffEvaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "EvaluationId")
    private Long evaluationId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "UnitId", nullable = false)
    private Integer unitId;

    @Column(name = "EvaluationYear", nullable = false)
    private Integer evaluationYear;

    @Enumerated(EnumType.STRING)
    @Column(name = "Classification", nullable = false, length = 50)
    private EvaluationClassification classification;

    /** Điểm tiêu chí chung, tối đa 30. Trống với các năm chưa chấm điểm. */
    @Column(name = "GeneralScore", precision = 5, scale = 2)
    private BigDecimal generalScore;

    /** Điểm kết quả thực hiện nhiệm vụ, tối đa 70. */
    @Column(name = "ResultScore", precision = 5, scale = 2)
    private BigDecimal resultScore;

    @Column(name = "Note", length = 500)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "Status", nullable = false, length = 30)
    private EvaluationStatus status;

    @Column(name = "EvaluatedBy")
    private Integer evaluatedBy;

    @Column(name = "EvaluatedAt")
    private LocalDateTime evaluatedAt;

    @Column(name = "HrNote", length = 500)
    private String hrNote;

    @Column(name = "HrReviewedBy")
    private Integer hrReviewedBy;

    @Column(name = "HrReviewedAt")
    private LocalDateTime hrReviewedAt;

    @Column(name = "CreatedAt")
    private LocalDateTime createdAt;

    @Column(name = "UpdatedAt")
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
        if (status == null) {
            status = EvaluationStatus.DRAFT;
        }
        if (classification == null) {
            classification = EvaluationClassification.UNRATED;
        }
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
