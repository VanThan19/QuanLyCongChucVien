package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu quá trình công tác trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkHistoryDTO {

    private Integer workId;
    private Integer employeeId;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String positionTitle;
    private String workingUnit;
    private String jobDescription;
    private String notes;
    private LocalDateTime createdAt;
}

