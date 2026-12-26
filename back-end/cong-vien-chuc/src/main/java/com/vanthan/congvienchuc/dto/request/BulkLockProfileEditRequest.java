package com.vanthan.congvienchuc.dto.request;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Yêu cầu khóa cổng chỉnh sửa hồ sơ hàng loạt (theo danh sách cán bộ hoặc theo toàn bộ đơn vị).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkLockProfileEditRequest {

    /** Danh sách employeeId cần khóa quyền sửa. */
    private List<Integer> employeeIds;

    /** ID đơn vị cần khóa quyền cho toàn bộ cán bộ. */
    private Integer unitId;
}
