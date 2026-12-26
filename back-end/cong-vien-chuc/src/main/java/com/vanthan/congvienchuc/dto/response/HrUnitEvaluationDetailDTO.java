package com.vanthan.congvienchuc.dto.response;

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
public class HrUnitEvaluationDetailDTO {

    private EvaluationSummaryDTO summary;
    private List<StaffEvaluationDTO> items;
}
