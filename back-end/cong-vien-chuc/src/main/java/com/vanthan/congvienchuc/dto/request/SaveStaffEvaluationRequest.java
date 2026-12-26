package com.vanthan.congvienchuc.dto.request;

import com.vanthan.congvienchuc.entity.EvaluationClassification;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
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
public class SaveStaffEvaluationRequest {

    @NotNull(message = "Mã cán bộ không được để trống")
    @Positive(message = "Mã cán bộ không hợp lệ")
    private Integer employeeId;

    @NotNull(message = "Năm đánh giá không được để trống")
    private Integer evaluationYear;

    @NotNull(message = "Mức xếp loại không được để trống")
    private EvaluationClassification classification;

    @DecimalMin(value = "0", message = "Điểm tiêu chí chung từ 0 đến 30")
    @DecimalMax(value = "30", message = "Điểm tiêu chí chung từ 0 đến 30")
    private BigDecimal generalScore;

    @DecimalMin(value = "0", message = "Điểm kết quả nhiệm vụ từ 0 đến 70")
    @DecimalMax(value = "70", message = "Điểm kết quả nhiệm vụ từ 0 đến 70")
    private BigDecimal resultScore;

    private String note;
}
