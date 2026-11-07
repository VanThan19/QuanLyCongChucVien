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
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UnitRepository unitRepository;
    private final EmployeeProfileRepository employeeProfileRepository;

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardStatsDTO getDashboardStats() {
        List<User> allUsers = userRepository.findAll();
        long totalUsers = allUsers.size();
        long activeUsers = allUsers.stream().filter(User::isActive).count();
        long lockedUsers = totalUsers - activeUsers;
        long totalUnits = unitRepository.count();
        long totalEmployees = employeeProfileRepository.count();

        Map<String, Long> roleDistribution = new HashMap<>();
        for (User u : allUsers) {
            for (Role r : u.getRoles()) {
                roleDistribution.merge(r.getRoleCode(), 1L, Long::sum);
            }
        }

        return AdminDashboardStatsDTO.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .lockedUsers(lockedUsers)
                .totalUnits(totalUnits)
                .totalEmployees(totalEmployees)
                .roleDistribution(roleDistribution)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserSummaryDTO> getUsers(String keyword, Integer unitId, String roleCode) {
        List<User> users = userRepository.findAll();
        Map<Integer, String> unitNameMap = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));

        return users.stream()
                .filter(u -> {
                    if (unitId != null && !unitId.equals(u.getUnitId())) {
                        return false;
                    }
                    if (roleCode != null && !roleCode.isBlank()) {
                        boolean matchRole = u.getRoles().stream()
                                .anyMatch(r -> r.getRoleCode().equalsIgnoreCase(roleCode.trim()));
                        if (!matchRole) return false;
                    }
                    if (keyword != null && !keyword.isBlank()) {
                        String kw = keyword.trim().toLowerCase();
                        boolean matchUsername = u.getUsername() != null && u.getUsername().toLowerCase().contains(kw);
                        boolean matchFullName = u.getFullName() != null && u.getFullName().toLowerCase().contains(kw);
                        boolean matchEmail = u.getEmail() != null && u.getEmail().toLowerCase().contains(kw);
                        return matchUsername || matchFullName || matchEmail;
                    }
                    return true;
                })
                .map(u -> toSummaryDTO(u, unitNameMap))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummaryDTO getUserById(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        Map<Integer, String> unitNameMap = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
        return toSummaryDTO(user, unitNameMap);
    }

    @Override
    @Transactional
    public UserSummaryDTO createUser(CreateUserRequest request) {
        if (userRepository.findByUsernameWithRoles(request.getUsername().trim()).isPresent()) {
            throw new IllegalArgumentException("Tên đăng nhập '" + request.getUsername().trim() + "' đã tồn tại!");
        }

        Set<Role> roles = new HashSet<>();
        if (request.getRoleCodes() != null && !request.getRoleCodes().isEmpty()) {
            for (String code : request.getRoleCodes()) {
                roleRepository.findByRoleCode(code).ifPresent(roles::add);
            }
        }
        if (roles.isEmpty()) {
            roleRepository.findByRoleCode("EMPLOYEE").ifPresent(roles::add);
        }

        User user = User.builder()
                .username(request.getUsername().trim())
                .passwordHash(request.getPassword().trim())
                .fullName(request.getFullName().trim())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .unitId(request.getUnitId())
                .active(true)
                .mustChangePassword(false)
                .createdAt(LocalDateTime.now())
                .roles(roles)
                .build();

        user = userRepository.save(user);

        Map<Integer, String> unitNameMap = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
        return toSummaryDTO(user, unitNameMap);
    }

    @Override
    @Transactional
    public UserSummaryDTO updateUser(Integer userId, UpdateUserRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));

        user.setFullName(request.getFullName().trim());
        user.setEmail(request.getEmail() != null ? request.getEmail().trim() : null);
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        user.setUnitId(request.getUnitId());
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        user.setUpdatedAt(LocalDateTime.now());

        if (request.getRoleCodes() != null) {
            Set<Role> roles = new HashSet<>();
            for (String code : request.getRoleCodes()) {
                roleRepository.findByRoleCode(code).ifPresent(roles::add);
            }
            if (!roles.isEmpty()) {
                user.setRoles(roles);
            }
        }

        user = userRepository.save(user);

        Map<Integer, String> unitNameMap = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
        return toSummaryDTO(user, unitNameMap);
    }

    @Override
    @Transactional
    public void resetPassword(Integer userId, ResetPasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        user.setPasswordHash(request.getNewPassword().trim());
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void toggleUserStatus(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        user.setActive(!user.isActive());
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Unit> getAllUnits() {
        return unitRepository.findAll();
    }

    @Override
    @Transactional
    public Unit createUnit(CreateUnitRequest request) {
        Unit unit = Unit.builder()
                .unitCode(request.getUnitCode().trim())
                .unitName(request.getUnitName().trim())
                .description(request.getDescription())
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();
        return unitRepository.save(unit);
    }

    @Override
    @Transactional
    public Unit updateUnit(Integer unitId, UpdateUnitRequest request) {
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn vị ID: " + unitId));
        unit.setUnitName(request.getUnitName().trim());
        unit.setDescription(request.getDescription());
        if (request.getIsActive() != null) {
            unit.setIsActive(request.getIsActive());
        }
        return unitRepository.save(unit);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Role> getAllRoles() {
        return roleRepository.findAll();
    }

    private UserSummaryDTO toSummaryDTO(User u, Map<Integer, String> unitNameMap) {
        List<String> roleCodes = u.getRoles().stream().map(Role::getRoleCode).collect(Collectors.toList());
        List<String> roleNames = u.getRoles().stream().map(Role::getRoleName).collect(Collectors.toList());
        String unitName = u.getUnitId() != null ? unitNameMap.getOrDefault(u.getUnitId(), "Chưa phân đơn vị") : "Chưa phân đơn vị";

        return UserSummaryDTO.builder()
                .userId(u.getUserId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .unitId(u.getUnitId())
                .unitName(unitName)
                .active(u.isActive())
                .mustChangePassword(u.isMustChangePassword())
                .lastLoginAt(u.getLastLoginAt())
                .createdAt(u.getCreatedAt())
                .roleCodes(roleCodes)
                .roleNames(roleNames)
                .build();
    }
}

