package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;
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
public class SaveSalaryHistoryRequest {

    @NotNull(message = "Mã cán bộ không được để trống")
    @Positive(message = "Mã cán bộ không hợp lệ")
    private Integer employeeId;

    @NotNull(message = "Ngày hưởng lương không được để trống")
    private LocalDate monthYear;

    private String rankCode;

    private String grade;

    @NotNull(message = "Hệ số lương không được để trống")
    @Positive(message = "Hệ số lương phải lớn hơn 0")
    private BigDecimal coefficient;

    private BigDecimal allowanceCoefficient;

    private String decisionNumber;

    private LocalDate decisionDate;

    private String notes;
}
