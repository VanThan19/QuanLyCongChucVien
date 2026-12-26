package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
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

    @NotBlank(message = "Vui lòng nhập số quyết định điều chuyển")
    private String decisionNumber; // Số quyết định điều chuyển

    private String transferReason;  // Lý do điều chuyển
    private String newPosition;     // Vị trí/chức danh tại đơn vị mới

    @NotBlank(message = "Vui lòng nhập ngày hiệu lực của quyết định")
    private String effectiveDate;   // Ngày có hiệu lực, dạng yyyy-MM-dd
}

