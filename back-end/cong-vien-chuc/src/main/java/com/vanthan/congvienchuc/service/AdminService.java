package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AdminDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.CreateUnitRequest;
import com.vanthan.congvienchuc.dto.CreateUserRequest;
import com.vanthan.congvienchuc.dto.ResetPasswordRequest;
import com.vanthan.congvienchuc.dto.UpdateUnitRequest;
import com.vanthan.congvienchuc.dto.UpdateUserRequest;
import com.vanthan.congvienchuc.dto.UserSummaryDTO;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.Unit;
import java.util.List;

public interface AdminService {

    AdminDashboardStatsDTO getDashboardStats();

    List<UserSummaryDTO> getUsers(String keyword, Integer unitId, String roleCode);

    UserSummaryDTO getUserById(Integer userId);

    UserSummaryDTO createUser(CreateUserRequest request);

    UserSummaryDTO updateUser(Integer userId, UpdateUserRequest request);

    void resetPassword(Integer userId, ResetPasswordRequest request);

    void toggleUserStatus(Integer userId);

    List<Unit> getAllUnits();

    Unit createUnit(CreateUnitRequest request);

    Unit updateUnit(Integer unitId, UpdateUnitRequest request);

    List<Role> getAllRoles();
}

