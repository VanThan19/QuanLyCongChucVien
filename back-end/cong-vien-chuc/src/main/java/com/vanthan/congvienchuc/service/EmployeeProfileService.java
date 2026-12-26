package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.request.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.vanthan.congvienchuc.dto.response.BulkActionResponse;
import com.vanthan.congvienchuc.dto.request.BulkLockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.BulkUnlockProfileEditRequest;
import com.vanthan.congvienchuc.dto.request.UnlockProfileEditRequest;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface EmployeeProfileService {

    Page<EmployeeProfileDTO> getAll(String keyword, Integer unitId, ProfileStatus profileStatus, Pageable pageable);

    EmployeeProfileDTO getById(Integer id);

    EmployeeProfileDTO create(EmployeeProfileRequest request);

    EmployeeProfileDTO update(Integer id, EmployeeProfileRequest request);

    /** Xóa mềm: IsDeleted = 1, ghi DeletedAt. */
    void delete(Integer id);

    /** Khôi phục hồ sơ đã xóa mềm theo mã cán bộ, chỉ dành cho Phòng TCCB. */
    EmployeeProfileDTO restore(String employeeCode);

    /** Tải lên và lưu ảnh chân dung 4x6 cho cán bộ. */
    EmployeeProfileDTO uploadPortrait(Integer id, MultipartFile file);

    /** Đọc file ảnh chân dung 4x6 của cán bộ. */
    Resource loadPortraitAsResource(Integer id);

    /** Xóa ảnh chân dung của cán bộ. */
    EmployeeProfileDTO deletePortrait(Integer id);

    /** Nộp hồ sơ để thẩm tra (chuyển DRAFT -> PENDING). */
    EmployeeProfileDTO submitProfile(Integer id);

    /** Phê duyệt hồ sơ chính thức (chuyển PENDING -> APPROVED). */
    EmployeeProfileDTO approveProfile(Integer id);

    /** Từ chối hồ sơ thẩm tra (chuyển PENDING -> REJECTED). */
    EmployeeProfileDTO rejectProfile(Integer id, String reason);

    /** Mở cổng chỉnh sửa hồ sơ có thời hạn (Trưởng đơn vị hoặc Nhân sự/Admin). */
    EmployeeProfileDTO unlockProfileEdit(Integer id, UnlockProfileEditRequest request);

    /** Khóa cổng chỉnh sửa hồ sơ ngay lập tức. */
    EmployeeProfileDTO lockProfileEdit(Integer id);

    /** Mở cổng chỉnh sửa hàng loạt (danh sách ID hoặc toàn bộ đơn vị). */
    BulkActionResponse bulkUnlockProfileEdit(BulkUnlockProfileEditRequest request);

    /** Khóa cổng chỉnh sửa hàng loạt (danh sách ID hoặc toàn bộ đơn vị). */
    BulkActionResponse bulkLockProfileEdit(BulkLockProfileEditRequest request);
}

