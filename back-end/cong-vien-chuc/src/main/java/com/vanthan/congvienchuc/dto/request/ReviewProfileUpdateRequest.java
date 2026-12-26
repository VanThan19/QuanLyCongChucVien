package com.vanthan.congvienchuc.dto.request;

import com.vanthan.congvienchuc.entity.RequestStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch từ nhân sự/quản lý.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewProfileUpdateRequest {

    @NotNull(message = "Trạng thái phê duyệt không được để trống")
    private RequestStatus status;

    private String reviewComment;
}
