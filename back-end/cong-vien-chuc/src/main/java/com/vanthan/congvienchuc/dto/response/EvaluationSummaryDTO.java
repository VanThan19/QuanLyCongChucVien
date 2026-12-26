package com.vanthan.congvienchuc.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EvaluationSummaryDTO {

    private Integer evaluationYear;
    private Integer unitId;
    private String unitName;
    private int totalStaff;
    private int ratedStaff;
    private int excellentCount;
    private int goodCount;
    private int satisfactoryCount;
    private int unsatisfactoryCount;
    private int unratedCount;
    private double excellentPercentage;
    private int maxExcellentAllowed;
    /** true: chấm thang 100 điểm, trần xuất sắc tính trên số người Hoàn thành tốt. */
    private boolean scored;
    @JsonProperty("isExceedingLimit")
    private boolean isExceedingLimit;
    private EvaluationStatus status;
    private String statusLabel;
    @JsonProperty("isLocked")
    private boolean isLocked;
    private boolean canWithdraw;
    private String hrNote;
    private String hrReviewedByName;
    private LocalDateTime hrReviewedAt;
    private LocalDateTime submittedAt;
    private LocalDateTime rejectedAt;
    private LocalDateTime approvedAt;
}
