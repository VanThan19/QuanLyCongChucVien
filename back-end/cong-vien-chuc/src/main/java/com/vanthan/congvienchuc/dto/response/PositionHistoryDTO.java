package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu lịch sử chức vụ trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionHistoryDTO {

    private Integer positionHistoryId;
    private Integer employeeId;
    private String positionTitle;
    private String unitName;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String decisionNumber;
    private LocalDate decisionDate;
    private String notes;
    private LocalDateTime createdAt;
}
