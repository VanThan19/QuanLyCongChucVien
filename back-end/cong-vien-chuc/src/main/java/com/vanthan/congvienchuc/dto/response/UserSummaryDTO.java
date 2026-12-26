package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDateTime;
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
public class UserSummaryDTO {

    private Integer userId;
    private Integer employeeId;
    /** Mã và tên trên hồ sơ đã nối, chỉ có trong danh sách của quản trị viên. */
    private String employeeCode;
    private String employeeName;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private Integer unitId;
    private String unitName;
    private boolean active;
    private boolean mustChangePassword;
    private LocalDateTime lastLoginAt;
    private LocalDateTime createdAt;
    private List<String> roleCodes;
    private List<String> roleNames;
}

