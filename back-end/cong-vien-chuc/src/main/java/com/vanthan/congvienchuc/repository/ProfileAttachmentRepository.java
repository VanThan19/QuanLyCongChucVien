package com.vanthan.congvienchuc.repository;

import com.vanthan.congvienchuc.entity.ProfileAttachment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProfileAttachmentRepository extends JpaRepository<ProfileAttachment, Long> {

    /**
     * Lấy danh sách hồ sơ số hóa còn hiệu lực của cán bộ, sắp xếp mới nhất lên đầu.
     */
    List<ProfileAttachment> findByEmployeeIdAndIsDeletedFalseOrderByAttachmentIdDesc(Integer employeeId);

    List<ProfileAttachment> findByEmployeeId(Integer employeeId);

    Optional<ProfileAttachment> findByAttachmentIdAndIsDeletedFalse(Long attachmentId);
}
