package com.vanthan.congvienchuc.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.vanthan.congvienchuc.entity.StaffCategory;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DisciplineAndRewardDTO {
    private Integer recordId;
    private Integer employeeId;
    private String employeeCode;
    private String birthName;
    private String unitName;
    private String currentPosition;
    private StaffCategory staffCategory;
    private String recordType; // REWARD hoặc DISCIPLINE
    private String recordTypeLabel; // Khen thưởng hoặc Kỷ luật
    private String category; // Hình thức (Bằng khen, Khiển trách...)
    private String decisionNumber;
    private LocalDate decisionDate;
    private LocalDate effectiveDate;
    private LocalDate expirationDate;
    @JsonProperty("isActiveDiscipline")
    private boolean isActiveDiscipline; // Đang còn hiệu lực kỷ luật hay không
    private String reason;
    private String signerName;
    private String attachmentUrl;
    private LocalDateTime createdAt;
}
