package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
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
public class UpdateUserRequest {

    @NotBlank(message = "Họ và tên không được để trống")
    private String fullName;

    private String email;
    private String phone;
    private Integer unitId;
    /** Hồ sơ cán bộ cần nối với tài khoản. */
    private Integer employeeId;
    private Boolean active;
    private List<String> roleCodes;
}

