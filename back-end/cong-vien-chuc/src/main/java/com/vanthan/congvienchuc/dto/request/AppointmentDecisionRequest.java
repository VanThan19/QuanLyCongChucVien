package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record AppointmentDecisionRequest(
        @NotNull(message = "Chọn loại quyết định") Kind kind,
        @NotBlank(message = "Nhập chức vụ") @Size(max = 255) String position,
        @NotBlank(message = "Nhập số quyết định") @Size(max = 100) String decisionNumber,
        LocalDate decisionDate,
        @NotNull(message = "Nhập ngày bắt đầu") LocalDate fromDate,
        @NotNull(message = "Nhập ngày hết nhiệm kỳ") LocalDate toDate) {

    public enum Kind {
        APPOINT("Bổ nhiệm"), REAPPOINT("Bổ nhiệm lại"), EXTEND("Kéo dài thời gian giữ chức vụ");

        private final String label;

        Kind(String label) {
            this.label = label;
        }

        public String label() {
            return label;
        }
    }
}
