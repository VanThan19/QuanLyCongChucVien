package com.vanthan.congvienchuc.dto.response;

import com.vanthan.congvienchuc.entity.StaffCategory;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO cảnh báo thời hạn nâng bậc lương định kỳ thường xuyên (chu kỳ 36 tháng đối với ngạch đại học).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayRiseWarningDTO {

    private Integer employeeId;
    private String employeeCode;
    private String fullName;
    private String gender;
    private Integer unitId;
    private String unitName;
    private String currentPosition;
    private StaffCategory staffCategory;
    private String rankCode;
    private String rankName;
    private Integer cycleYears;             // Chu kỳ xét nâng bậc (2 năm hoặc 3 năm theo NĐ 204)
    private Integer maxGrade;               // Bậc tối đa của ngạch
    private boolean atMaxGrade;             // Đã kịch khung bậc (xét thâm niên vượt khung)
    private String currentGrade;
    private BigDecimal currentCoefficient;
    private BigDecimal allowanceCoefficient;
    private LocalDate currentEffectiveDate; // Ngày bắt đầu hưởng bậc hiện tại
    private LocalDate nextPayRiseDate;       // Ngày đến hạn nâng bậc (effectiveDate + 3 năm)
    private Long daysRemaining;             // Số ngày còn lại (âm nếu đã quá hạn)
    private String warningStatus;           // DUE_NOW (Đã đến hạn), UPCOMING_30 (Sắp đến hạn trong 30 ngày), UPCOMING_90 (Trong 90 ngày), NORMAL
    private String warningLabel;            // "Đã đến hạn nâng bậc", "Còn 25 ngày", v.v.
    private String suggestedNextGrade;      // Dự kiến bậc tiếp theo (ví dụ: Bậc 4 -> Bậc 5)
    private BigDecimal suggestedNextCoeff;  // Dự kiến hệ số tiếp theo

    // Kỷ luật trong thời gian giữ bậc hiện hưởng, theo Thông tư 08/2013/TT-BNV sửa đổi bởi Thông tư 03/2021/TT-BNV
    private boolean hasActiveDiscipline;
    private String disciplineNote;
    private Integer postponedMonths;
}
