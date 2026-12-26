package com.vanthan.congvienchuc.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalaryHistoryDTO {

    private Integer salaryHistoryId;
    private Integer employeeId;
    private String employeeName;
    private String employeeCode;
    private LocalDate monthYear; // Ngày hưởng lương
    private String rankCode;     // Mã ngạch
    private String rankName;     // Tên ngạch (suy luận từ mã)
    private String grade;        // Bậc lương
    private BigDecimal coefficient;          // Hệ số lương
    private BigDecimal allowanceCoefficient; // Hệ số phụ cấp
    private String decisionNumber;          // Số quyết định
    private LocalDate decisionDate;         // Ngày quyết định
    private String notes;                   // Ghi chú
    private LocalDate nextPayRiseDate;      // Ngày dự kiến nâng bậc tiếp theo (MonthYear + 24 hoặc 36 tháng)
    private Integer cycleYears;             // Chu kỳ nâng bậc áp dụng (2 hoặc 3 năm)
    private Long daysRemaining;            // Số ngày còn lại đến hạn nâng bậc
    private String statusLabel;             // ĐẾN HẠN / SẮP ĐẾN HẠN / ĐANG HƯỞNG
    private LocalDateTime createdAt;
}
