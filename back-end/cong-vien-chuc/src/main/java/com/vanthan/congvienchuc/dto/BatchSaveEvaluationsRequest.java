package com.vanthan.congvienchuc.dto;

import com.vanthan.congvienchuc.entity.EvaluationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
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
public class BatchSaveEvaluationsRequest {

    @NotNull(message = "Năm đánh giá không được để trống")
    private Integer evaluationYear;

    private EvaluationStatus status; // DRAFT hoặc SUBMITTED

    @NotEmpty(message = "Danh sách đánh giá không được để trống")
    @Valid
    private List<SaveStaffEvaluationRequest> items;
}
