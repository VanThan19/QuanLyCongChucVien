package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Thông tin lịch sử chức vụ, chức danh, đơn vị công tác của cán bộ.
 * Khớp bảng PositionHistories trong CSDL.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "PositionHistories",
        indexes = {
                @Index(name = "IX_PositionHistories_EmployeeId", columnList = "EmployeeId")
        }
)
public class PositionHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "PositionHistoryId")
    private Integer positionHistoryId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "PositionTitle", nullable = false, length = 255)
    private String positionTitle;

    @Column(name = "UnitName", length = 255)
    private String unitName;

    @Column(name = "FromDate")
    private LocalDate fromDate;

    @Column(name = "ToDate")
    private LocalDate toDate;

    @Column(name = "DecisionNumber", length = 100)
    private String decisionNumber;

    @Column(name = "DecisionDate")
    private LocalDate decisionDate;

    @Column(name = "Notes", columnDefinition = "NVARCHAR(MAX)")
    private String notes;

    @Column(name = "CreatedAt", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
