package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.EvaluationClassification;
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
public class StaffEvaluationDTO {

    private Long evaluationId;
    private Integer employeeId;
    private String employeeCode;
    private String fullName;
    private String gender;
    private String currentPosition;
    private String civilServiceRank;
    private String highestQualification;
    private Integer unitId;
    private String unitName;
    private Integer evaluationYear;
    private EvaluationClassification classification;
    private String classificationLabel;
    private String note;
    private EvaluationStatus status;
    private String statusLabel;
    private Integer evaluatedBy;
    private String evaluatedByName;
    private LocalDateTime evaluatedAt;
}
