package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Việc phải làm sau mỗi lần sửa hồ sơ: chuyển hồ sơ về chờ duyệt lại khi cần và ghi nhật ký. */
@Component
@RequiredArgsConstructor
public class ProfileEditTracker {

    private static final String ACTION = "UPDATE";
    private static final String ENTITY = "EmployeeProfile";

    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final AuditLogService auditLogService;

    /**
     * Cán bộ tự sửa hồ sơ đã duyệt (lúc được mở cổng) thì hồ sơ phải chờ Phòng TCCB duyệt lại.
     * Phòng TCCB sửa hồ sơ của người khác thì giữ nguyên trạng thái.
     */
    static ProfileStatus statusAfterOwnEdit(ProfileStatus previous) {
        if (previous == null) {
            return ProfileStatus.DRAFT;
        }
        boolean approved = previous == ProfileStatus.APPROVED || previous == ProfileStatus.ACTIVE;
        return approved ? ProfileStatus.PENDING : previous;
    }

    /**
     * Gọi sau khi thêm, sửa, xóa một mục của hồ sơ (đào tạo, gia đình, tệp đính kèm...).
     *
     * @param before nội dung cũ, null khi thêm mới
     * @param after  nội dung mới, null khi xóa
     */
    public void sectionChanged(Integer employeeId, String section, String before, String after) {
        employeeProfileRepository.findById(employeeId).ifPresent(profile -> {
            if (!employeeAccess.isStaffFor(employeeId)) {
                ProfileStatus next = statusAfterOwnEdit(profile.getProfileStatus());
                if (next != profile.getProfileStatus()) {
                    profile.setProfileStatus(next);
                    employeeProfileRepository.save(profile);
                }
            }
            if (Objects.equals(before, after)) {
                return;
            }
            log(profile, before == null ? null : section + ": " + before, after == null ? null : section + ": " + after);
        });
    }

    /** Ghi các trường đã đổi của hồ sơ. Lưu mà không đổi gì thì không ghi. */
    public void contentChanged(EmployeeProfile profile, Map<String, String> before) {
        Map<String, String> after = ProfileSnapshot.of(profile);
        if (!before.equals(after)) {
            log(profile, ProfileSnapshot.differences(before, after), ProfileSnapshot.differences(after, before));
        }
    }

    private void log(EmployeeProfile profile, String before, String after) {
        String owner = profile.getEmployeeCode() + " " + profile.getBirthName() + ": ";
        auditLogService.logByCurrentUser(ACTION, ENTITY, String.valueOf(profile.getEmployeeId()),
                before == null ? null : owner + before, after == null ? null : owner + after);
    }
}
