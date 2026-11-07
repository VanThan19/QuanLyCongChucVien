package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.EvaluationStatus;
import java.util.List;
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
public class AllUnitsEvaluationSummaryDTO {

    private int evaluationYear;
    private int totalUnits;
    private int submittedCount;
    private int approvedCount;
    private int draftCount;
    private int exceedingLimitCount;
    private int totalSchoolStaff;
    private int totalSchoolExcellent;
    private double schoolExcellentPercentage;

    private List<UnitEvaluationStatusItem> unitItems;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UnitEvaluationStatusItem {
        private Integer unitId;
        private String unitName;
        private String leaderName;
        private int totalStaff;
        private int excellentCount;
        private double excellentPercentage;
        private int goodCount;
        private int satisfactoryCount;
        private int unsatisfactoryCount;
        private int unratedCount;
        private int maxExcellentAllowed;
        private boolean isExceedingLimit;
        private EvaluationStatus status;
        private String statusLabel;
    }
}

