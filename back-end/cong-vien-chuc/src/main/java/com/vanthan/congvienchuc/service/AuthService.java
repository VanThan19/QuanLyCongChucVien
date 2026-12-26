package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.LoginRequest;
import com.vanthan.congvienchuc.dto.LoginResponse;

public interface AuthService {

    LoginResponse login(LoginRequest request);

    /** Trả về phiên đăng nhập mới vì đổi mật khẩu làm các token cũ hết hiệu lực. */
    LoginResponse changePassword(com.vanthan.congvienchuc.dto.ChangePasswordRequest request);

    com.vanthan.congvienchuc.dto.UserSummaryDTO getCurrentUser();
}
