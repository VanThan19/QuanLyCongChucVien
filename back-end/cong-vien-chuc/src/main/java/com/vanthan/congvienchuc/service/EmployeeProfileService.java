package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.EmployeeProfileDTO;
import com.vanthan.congvienchuc.dto.EmployeeProfileRequest;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface EmployeeProfileService {

    Page<EmployeeProfileDTO> getAll(String keyword, Integer unitId, ProfileStatus profileStatus, Pageable pageable);

    EmployeeProfileDTO getById(Integer id);

    EmployeeProfileDTO create(EmployeeProfileRequest request);

    EmployeeProfileDTO update(Integer id, EmployeeProfileRequest request);

    /** Xóa mềm: IsDeleted = 1, ghi DeletedAt. */
    void delete(Integer id);

    /** Tải lên và lưu ảnh chân dung 4x6 cho cán bộ. */
    EmployeeProfileDTO uploadPortrait(Integer id, org.springframework.web.multipart.MultipartFile file);

    /** Đọc file ảnh chân dung 4x6 của cán bộ. */
    org.springframework.core.io.Resource loadPortraitAsResource(Integer id);

    /** Xóa ảnh chân dung của cán bộ. */
    EmployeeProfileDTO deletePortrait(Integer id);

    /** Nộp hồ sơ để thẩm tra (chuyển DRAFT -> PENDING). */
    EmployeeProfileDTO submitProfile(Integer id);

    /** Phê duyệt hồ sơ chính thức (chuyển PENDING -> APPROVED). */
    EmployeeProfileDTO approveProfile(Integer id);

    /** Từ chối hồ sơ thẩm tra (chuyển PENDING -> REJECTED). */
    EmployeeProfileDTO rejectProfile(Integer id, String reason);
}

