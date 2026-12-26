package com.vanthan.congvienchuc.dto.response;

import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import java.time.LocalDateTime;
import java.math.BigDecimal;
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
    private BigDecimal generalScore;
    private BigDecimal resultScore;
    /** Năm của kết quả này có chấm thang 100 điểm hay không. */
    private boolean scored;
    private EvaluationStatus status;
    private String statusLabel;
    private Integer evaluatedBy;
    private String evaluatedByName;
    private LocalDateTime evaluatedAt;

    /** Trưởng đơn vị, do Phòng TCCB xếp loại. */
    private boolean unitLeader;
    /** Đã có kết quả được duyệt ở đơn vị khác trong năm, đơn vị này chỉ xem. */
    private boolean ratedByOtherUnit;
    /** Đã rời đơn vị sau khi được duyệt kết quả tại đây. */
    private boolean transferredOut;
    private String transferNote;
}
