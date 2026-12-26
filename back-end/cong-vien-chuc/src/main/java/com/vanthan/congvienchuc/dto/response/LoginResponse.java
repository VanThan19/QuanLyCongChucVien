package com.vanthan.congvienchuc.dto.response;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

/** JWT kèm thông tin tài khoản và các mã vai trò. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    private String accessToken;
    private String tokenType;
    private long expiresIn;
    private Integer userId;
    private Integer employeeId;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private Integer unitId;
    private boolean mustChangePassword;
    private List<String> roles;
    private LocalDateTime createdAt;
    private LocalDateTime lastLoginAt;
    private boolean active;
}
