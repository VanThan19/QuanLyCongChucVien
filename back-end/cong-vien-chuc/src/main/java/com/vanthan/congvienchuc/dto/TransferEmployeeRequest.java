package com.vanthan.congvienchuc.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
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
public class TransferEmployeeRequest {

    @NotNull(message = "Mã cán bộ không được để trống")
    @Positive(message = "Mã cán bộ không hợp lệ")
    private Integer employeeId;

    @NotNull(message = "Đơn vị tiếp nhận không được để trống")
    @Positive(message = "Đơn vị tiếp nhận không hợp lệ")
    private Integer targetUnitId;

    private String decisionNumber; // Số quyết định điều chuyển
    private String transferReason;  // Lý do điều chuyển
    private String newPosition;     // Vị trí/chức danh tại đơn vị mới
    private String effectiveDate;   // Ngày có hiệu lực
}

