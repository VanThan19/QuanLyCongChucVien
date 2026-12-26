package com.vanthan.congvienchuc.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AllUnitsEvaluationSummaryDTO {

    private int reviewedCount;

    private int evaluationYear;
    private int totalUnits;
    private int submittedCount;
    private int approvedCount;
    private int rejectedCount;
    private int draftCount;
    private int exceedingLimitCount;
    private boolean scored;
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
        private boolean missingLeader;
        private boolean viewerIsLeader;
        private boolean awaitingBoard;
        private int totalStaff;
        private int excellentCount;
        private double excellentPercentage;
        private int goodCount;
        private int satisfactoryCount;
        private int unsatisfactoryCount;
        private int unratedCount;
        private int maxExcellentAllowed;
        @JsonProperty("isExceedingLimit")
        private boolean isExceedingLimit;
        private EvaluationStatus status;
        private String statusLabel;
        private String hrNote;
        private String hrReviewedByName;
        private LocalDateTime hrReviewedAt;
    }
}

