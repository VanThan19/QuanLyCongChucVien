package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Cho một cán bộ nghỉ hưu, thôi việc hoặc chuyển công tác ra ngoài cơ quan. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SeparateEmployeeRequest {

    @NotNull(message = "Mã cán bộ không được để trống")
    private Integer employeeId;

    @NotBlank(message = "Vui lòng chọn hình thức nghỉ")
    @Pattern(regexp = "RETIRED|RESIGNED|MOVED_OUT", message = "Hình thức nghỉ không hợp lệ")
    private String leaveType;

    @NotNull(message = "Vui lòng nhập ngày nghỉ theo quyết định")
    private LocalDate leaveDate;

    @NotBlank(message = "Vui lòng nhập số quyết định")
    @Size(max = 100, message = "Số quyết định tối đa 100 ký tự")
    private String decisionNumber;
}
