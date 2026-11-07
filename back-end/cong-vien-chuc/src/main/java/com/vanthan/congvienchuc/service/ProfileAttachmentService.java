package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.ProfileAttachmentDTO;
import com.vanthan.congvienchuc.entity.ProfileAttachment;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface ProfileAttachmentService {

    /**
     * Lấy danh sách hồ sơ số hóa của cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách hồ sơ số hóa
     */
    List<ProfileAttachmentDTO> getByEmployeeId(Integer employeeId);

    /**
     * Tải lên và lưu trữ hồ sơ số hóa cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param file tệp đính kèm
     * @param category loại tài liệu (Bằng cấp, Quyết định, Giấy tờ, Khác)
     * @param description mô tả thêm
     * @return thông tin hồ sơ số hóa đã lưu
     */
    ProfileAttachmentDTO upload(Integer employeeId, MultipartFile file, String category, String description);

    /**
     * Lấy tệp tài nguyên để xem hoặc tải xuống.
     *
     * @param attachmentId mã hồ sơ đính kèm
     * @return Resource tệp tin
     */
    Resource loadFileAsResource(Long attachmentId);

    /**
     * Lấy thông tin entity của tệp đính kèm.
     *
     * @param attachmentId mã hồ sơ đính kèm
     * @return entity ProfileAttachment
     */
    ProfileAttachment getEntity(Long attachmentId);

    /**
     * Xóa hồ sơ số hóa theo ID (soft delete).
     *
     * @param attachmentId mã hồ sơ đính kèm
     */
    void delete(Long attachmentId);
}
