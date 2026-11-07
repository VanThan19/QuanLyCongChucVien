package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.EvaluationStatus;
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
    private boolean isExceedingLimit;
    private EvaluationStatus status;
    private String statusLabel;
}
