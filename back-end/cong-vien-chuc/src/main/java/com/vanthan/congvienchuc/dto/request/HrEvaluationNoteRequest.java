package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HrEvaluationNoteRequest {

    @Size(max = 500, message = "Ghi chú / lý do không được vượt quá 500 ký tự")
    private String note;
}
