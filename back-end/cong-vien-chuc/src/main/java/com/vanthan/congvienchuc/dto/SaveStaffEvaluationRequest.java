package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.EvaluationClassification;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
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

    private String note;
}
