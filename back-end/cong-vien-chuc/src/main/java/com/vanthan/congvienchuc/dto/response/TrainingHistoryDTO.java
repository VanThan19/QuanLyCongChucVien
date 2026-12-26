package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu quá trình đào tạo trả về cho client.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrainingHistoryDTO {

    private Integer trainingId;
    private Integer employeeId;
    private String schoolName;
    private String major;
    private LocalDate fromDate;
    private LocalDate toDate;
    private String trainingType;
    private String certificate;
    private String notes;
    private LocalDateTime createdAt;
}

