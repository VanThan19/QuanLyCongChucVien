package com.vanthan.congvienchuc.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "SalaryHistories")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalaryHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "SalaryHistoryId")
    private Integer salaryHistoryId;

    @Column(name = "EmployeeId", nullable = false)
    private Integer employeeId;

    @Column(name = "MonthYear", nullable = false)
    private LocalDate monthYear; // Ngày bắt đầu hưởng bậc lương

    @Column(name = "RankCode", length = 50)
    private String rankCode; // Mã ngạch (ví dụ V.07.01.03)

    @Column(name = "Grade", length = 20)
    private String grade; // Bậc lương (ví dụ: Bậc 1, Bậc 2...)

    @Column(name = "Coefficient", precision = 5, scale = 2)
    private BigDecimal coefficient; // Hệ số lương (ví dụ: 2.34, 2.67, 4.40...)

    @Column(name = "AllowanceCoefficient", precision = 5, scale = 2)
    private BigDecimal allowanceCoefficient; // Hệ số phụ cấp (ví dụ chức vụ, thâm niên)

    @Column(name = "DecisionNumber", length = 100)
    private String decisionNumber; // Số quyết định nâng lương (ví dụ: 125/QĐ-ĐHCT)

    @Column(name = "DecisionDate")
    private LocalDate decisionDate; // Ngày ban hành quyết định

    @Column(name = "Notes", columnDefinition = "NVARCHAR(MAX)")
    private String notes; // Căn cứ / Ghi chú nâng lương

    @Column(name = "CreatedAt", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
