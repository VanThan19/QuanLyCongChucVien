package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.LoginRequest;
import com.vanthan.congvienchuc.dto.LoginResponse;
import com.vanthan.congvienchuc.dto.ChangePasswordRequest;
import com.vanthan.congvienchuc.dto.UserSummaryDTO;

public interface AuthService {

    LoginResponse login(LoginRequest request);

    /** Trả về phiên đăng nhập mới vì đổi mật khẩu làm các token cũ hết hiệu lực. */
    LoginResponse changePassword(ChangePasswordRequest request);

    UserSummaryDTO getCurrentUser();
}
