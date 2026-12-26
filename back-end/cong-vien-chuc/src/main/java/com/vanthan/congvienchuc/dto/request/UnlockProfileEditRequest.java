package com.vanthan.congvienchuc.dto.request;

import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Yêu cầu mở cổng chỉnh sửa hồ sơ có thời hạn.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UnlockProfileEditRequest {

    /** Số ngày cho phép chỉnh sửa (ví dụ: 3, 7, 14, 30 ngày). */
    private Integer days;

    /** Ngày giờ cụ thể hết hạn mở quyền sửa. */
    private LocalDateTime untilDate;

    /** Lý do mở quyền chỉnh sửa (ví dụ: Cập nhật văn bằng mới, Bổ sung quá trình công tác...). */
    private String reason;
}
