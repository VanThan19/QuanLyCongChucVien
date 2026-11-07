package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.LoginRequest;
import com.vanthan.congvienchuc.dto.LoginResponse;

public interface AuthService {

    LoginResponse login(LoginRequest request);

    void changePassword(com.vanthan.congvienchuc.dto.ChangePasswordRequest request);
}
