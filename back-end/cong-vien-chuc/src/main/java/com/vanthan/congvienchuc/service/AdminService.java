package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AdminDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.request.CreateUnitRequest;
import com.vanthan.congvienchuc.dto.request.CreateUserRequest;
import com.vanthan.congvienchuc.dto.response.LinkableProfileDTO;
import com.vanthan.congvienchuc.dto.request.ResetPasswordRequest;
import com.vanthan.congvienchuc.dto.response.RoleDTO;
import com.vanthan.congvienchuc.dto.response.UnitDTO;
import com.vanthan.congvienchuc.dto.request.UpdateUnitRequest;
import com.vanthan.congvienchuc.dto.request.UpdateUserRequest;
import com.vanthan.congvienchuc.dto.response.UserSummaryDTO;
import java.util.List;

public interface AdminService {

    AdminDashboardStatsDTO getDashboardStats();

    List<UserSummaryDTO> getUsers(String keyword, Integer unitId, String roleCode);

    UserSummaryDTO getUserById(Integer userId);

    UserSummaryDTO createUser(CreateUserRequest request);

    UserSummaryDTO updateUser(Integer userId, UpdateUserRequest request);

    void resetPassword(Integer userId, ResetPasswordRequest request);

    void toggleUserStatus(Integer userId);

    List<UnitDTO> getAllUnits();

    UnitDTO createUnit(CreateUnitRequest request);

    UnitDTO updateUnit(Integer unitId, UpdateUnitRequest request);

    List<RoleDTO> getAllRoles();

    /** Hồ sơ chưa nối tài khoản có mã hoặc họ tên chứa từ khóa. */
    List<LinkableProfileDTO> searchLinkableProfiles(String keyword);
}

