package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.dto.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * EMPLOYEE chỉ sửa employeeId của chính mình.
 * Có UserEmployeeLinks thì lấy EmployeeId đó.
 * Chưa liên kết thì lấy hồ sơ đang hoạt động có mã cán bộ trùng username.
 */
@Component("employeeAccess")
@RequiredArgsConstructor
public class EmployeeAccess {

    private static final Set<String> STAFF_WRITE_ROLES = Set.of("ADMIN", "HR_MANAGER", "HR_OFFICER");

    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final EmployeeProfileRepository employeeProfileRepository;

    public boolean canView(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            return false;
        }
        if (isStaff(currentUser)) {
            return true;
        }
        if (currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            if (employeeId == null) {
                return false;
            }
            Integer userUnitId = currentUser.getUser().getUnitId();
            if (userUnitId == null) {
                return false;
            }
            return employeeProfileRepository.findById(employeeId)
                    .map(e -> userUnitId.equals(e.getUnitId()))
                    .orElse(false);
        }
        if (employeeId == null || !currentUser.getRoleCodes().contains("EMPLOYEE")) {
            return false;
        }
        return employeeId.equals(employeeIdOf(currentUser));
    }

    public boolean canUpdate(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            return false;
        }
        if (isStaff(currentUser)) {
            return true;
        }
        if (currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            if (employeeId == null) {
                return false;
            }
            Integer userUnitId = currentUser.getUser().getUnitId();
            if (userUnitId == null) {
                return false;
            }
            return employeeProfileRepository.findById(employeeId)
                    .map(e -> userUnitId.equals(e.getUnitId()))
                    .orElse(false);
        }
        if (employeeId == null || !currentUser.getRoleCodes().contains("EMPLOYEE")) {
            return false;
        }
        return employeeId.equals(employeeIdOf(currentUser));
    }

    /** Cán bộ chỉ tạo hồ sơ có mã trùng username. Trưởng đơn vị chỉ tạo hồ sơ thuộc đơn vị mình. Vai trò nhân sự tạo hồ sơ bất kỳ. */
    public boolean canCreate(EmployeeProfileRequest request) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null || request == null) {
            return false;
        }
        if (isStaff(currentUser)) {
            return true;
        }
        if (currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            Integer userUnitId = currentUser.getUser().getUnitId();
            return userUnitId != null && userUnitId.equals(request.getUnitId());
        }
        if (!currentUser.getRoleCodes().contains("EMPLOYEE")) {
            return false;
        }
        String code = request.getEmployeeCode() == null ? "" : request.getEmployeeCode().trim();
        return code.equalsIgnoreCase(currentUser.getUsername());
    }

    public boolean canDelete(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null || employeeId == null) {
            return false;
        }
        if (isStaff(currentUser)) {
            return true;
        }
        if (currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            Integer userUnitId = currentUser.getUser().getUnitId();
            if (userUnitId == null) {
                return false;
            }
            return employeeProfileRepository.findById(employeeId)
                    .map(e -> userUnitId.equals(e.getUnitId()))
                    .orElse(false);
        }
        return false;
    }

    public CustomUserDetails requireUser() {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            throw new IllegalStateException("Không có người dùng đăng nhập");
        }
        return currentUser;
    }

    private boolean isStaff(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().stream().anyMatch(STAFF_WRITE_ROLES::contains);
    }

    public CustomUserDetails currentUserOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails currentUser) {
            return currentUser;
        }
        return null;
    }

    private Integer employeeIdOf(CustomUserDetails currentUser) {
        Integer userId = currentUser.getUser().getUserId();
        Optional<UserEmployeeLink> link = userEmployeeLinkRepository.findByUserId(userId);
        if (link.isPresent()) {
            return link.get().getEmployeeId();
        }
        return employeeProfileRepository
                .findByEmployeeCodeIgnoreCaseAndDeletedFalse(currentUser.getUsername())
                .map(EmployeeProfile::getEmployeeId)
                .orElse(null);
    }
}
