package com.vanthan.congvienchuc.security;

import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import java.time.LocalDateTime;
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

    private static final Set<String> STAFF_WRITE_ROLES = Set.of("HR_MANAGER", "HR_OFFICER");

    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final EmployeeProfileRepository employeeProfileRepository;

    public boolean canView(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            return false;
        }
        if (seesAll(currentUser)) {
            return true;
        }
        if (employeeId == null) {
            return false;
        }
        if (isSameUnitAsManager(currentUser, employeeId)) {
            return true;
        }
        return currentUser.getRoleCodes().contains("EMPLOYEE")
                && employeeId.equals(employeeIdOf(currentUser));
    }

    /** Phòng TCCB sửa hồ sơ của người khác. Hồ sơ của chính mình thì ai cũng chỉ sửa được khi chưa duyệt hoặc đang mở cổng. */
    public boolean canUpdate(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            return false;
        }
        boolean ownProfile = isOwnProfile(currentUser, employeeId);
        if (isStaff(currentUser) && !ownProfile) {
            return true;
        }
        if (!ownProfile || !(isStaff(currentUser) || currentUser.getRoleCodes().contains("EMPLOYEE"))) {
            return false;
        }
        return employeeProfileRepository.findById(employeeId)
                .map(p -> {
                    if (p.getProfileStatus() == null
                            || p.getProfileStatus() == ProfileStatus.DRAFT
                            || p.getProfileStatus() == ProfileStatus.REJECTED) {
                        return true;
                    }
                    return p.getEditWindowUntil() != null && p.getEditWindowUntil().isAfter(LocalDateTime.now());
                })
                .orElse(false);
    }

    /** Cho phép chủ sở hữu hồ sơ gửi yêu cầu bổ sung lý lịch kể cả khi hồ sơ đang khóa (PENDING/APPROVED). */
    public boolean canRequestUpdate(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null || employeeId == null) {
            return false;
        }
        if (isStaff(currentUser)) {
            return true;
        }
        if (currentUser.getRoleCodes().contains("EMPLOYEE")) {
            return employeeId.equals(employeeIdOf(currentUser));
        }
        return false;
    }

    /** Kiểm tra quyền mở/khóa cổng chỉnh sửa hồ sơ. */
    public boolean canManageEditWindow(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null || employeeId == null) {
            return false;
        }
        // Không ai tự mở cổng sửa hồ sơ của chính mình, kể cả người của Phòng TCCB
        if (isOwnProfile(currentUser, employeeId)) {
            return false;
        }
        return isStaff(currentUser) || isSameUnitAsManager(currentUser, employeeId);
    }

    /** Trưởng đơn vị chỉ được xem/quản lý cổng sửa các hồ sơ đang hoạt động trực thuộc đơn vị mình. */
    private boolean isSameUnitAsManager(CustomUserDetails currentUser, Integer employeeId) {
        if (!currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            return false;
        }
        Integer userUnitId = currentUser.getUser().getUnitId();
        if (userUnitId == null) {
            return false;
        }
        return employeeProfileRepository.findActiveById(employeeId)
                .map(e -> userUnitId.equals(e.getUnitId()))
                .orElse(false);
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
        return isStaffFor(employeeId);
    }

    public CustomUserDetails requireUser() {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser == null) {
            throw new IllegalStateException("Không có người dùng đăng nhập");
        }
        return currentUser;
    }

    /** Đang làm việc với tư cách Phòng TCCB. Với hồ sơ của chính mình thì họ theo quy định như mọi cán bộ. */
    public boolean isStaffFor(Integer employeeId) {
        CustomUserDetails currentUser = currentUserOrNull();
        return currentUser != null && isStaff(currentUser) && !isOwnProfile(currentUser, employeeId);
    }

    /** Lương, hợp đồng, khen thưởng, kỷ luật của ai thì người khác ghi, để không tự nâng lương cho mình. */
    public void requireOtherPerson(Integer employeeId, String recordName) {
        CustomUserDetails currentUser = currentUserOrNull();
        if (currentUser != null && isOwnProfile(currentUser, employeeId)) {
            throw new ForbiddenException("Bạn không được tự ghi " + recordName
                    + " của chính mình. Hãy nhờ người khác của Phòng TCCB thực hiện.");
        }
    }

    private boolean isOwnProfile(CustomUserDetails currentUser, Integer employeeId) {
        return employeeId != null && employeeId.equals(employeeIdOf(currentUser));
    }

    /** Được xem hồ sơ toàn cơ quan. Ban Giám hiệu chỉ xem, không sửa. */
    public boolean seesAll(CustomUserDetails currentUser) {
        return isStaff(currentUser) || currentUser.getRoleCodes().contains("BOARD");
    }

    public boolean isStaff(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().stream().anyMatch(STAFF_WRITE_ROLES::contains);
    }

    public CustomUserDetails currentUserOrNull() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails currentUser) {
            return currentUser;
        }
        return null;
    }

    public Integer employeeIdOf(CustomUserDetails currentUser) {
        return employeeIdOf(currentUser.getUser());
    }

    public Integer employeeIdOf(User user) {
        Optional<UserEmployeeLink> link = userEmployeeLinkRepository.findByUserId(user.getUserId());
        if (link.isPresent()) {
            return link.get().getEmployeeId();
        }
        return employeeProfileRepository
                .findByEmployeeCodeIgnoreCaseAndDeletedFalse(user.getUsername())
                .map(EmployeeProfile::getEmployeeId)
                .orElse(null);
    }
}

