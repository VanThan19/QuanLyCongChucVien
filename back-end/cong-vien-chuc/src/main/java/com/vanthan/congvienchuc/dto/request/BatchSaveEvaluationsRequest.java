package com.vanthan.congvienchuc.dto.request;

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

    /** Giữ để tương thích client cũ. Máy chủ bỏ qua giá trị này và luôn lưu dự thảo. */
    private EvaluationStatus status;

    @NotEmpty(message = "Danh sách đánh giá không được để trống")
    @Valid
    private List<SaveStaffEvaluationRequest> items;
}
