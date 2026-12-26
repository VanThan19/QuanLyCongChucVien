package com.vanthan.congvienchuc.dto.response;

import com.vanthan.congvienchuc.entity.RequestStatus;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu yêu cầu bổ sung lý lịch viên chức trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileUpdateRequestDTO {

    private Long requestId;
    private Integer employeeId;
    private String employeeCode;
    private String unitName;
    private Integer requestedBy;
    private String requesterName;
    private String requestTitle;
    private String requestDescription;
    private String requestedChanges;
    private RequestStatus requestStatus;
    private Integer reviewedBy;
    private String reviewerName;
    private LocalDateTime reviewedAt;
    private String reviewComment;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
