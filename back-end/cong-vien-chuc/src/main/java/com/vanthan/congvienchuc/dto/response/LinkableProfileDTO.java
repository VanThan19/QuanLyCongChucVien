package com.vanthan.congvienchuc.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Hồ sơ chưa có tài khoản, để quản trị viên chọn khi nối. Chỉ gồm thông tin đủ nhận ra đúng người. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LinkableProfileDTO {
    private Integer employeeId;
    private String employeeCode;
    private String birthName;
    private String currentPosition;
    private Integer unitId;
    private String unitName;
}
