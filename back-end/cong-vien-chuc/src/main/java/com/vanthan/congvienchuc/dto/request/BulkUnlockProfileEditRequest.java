package com.vanthan.congvienchuc.dto.request;

import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Yêu cầu mở cổng chỉnh sửa hồ sơ hàng loạt (theo danh sách cán bộ hoặc theo toàn bộ đơn vị).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkUnlockProfileEditRequest {

    /** Danh sách employeeId cần mở quyền sửa (nếu chọn từng người hoặc chọn tất cả trên trang). */
    private List<Integer> employeeIds;

    /** ID đơn vị cần mở quyền cho toàn bộ cán bộ (nếu áp dụng cho cả đơn vị). */
    private Integer unitId;

    /** Số ngày cho phép chỉnh sửa (mặc định 7 ngày). */
    private Integer days;

    /** Ngày giờ cụ thể hết hạn mở quyền sửa (tùy chọn). */
    private LocalDateTime untilDate;

    /** Lý do mở quyền chỉnh sửa. */
    private String reason;
}
