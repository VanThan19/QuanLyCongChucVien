package com.vanthan.congvienchuc.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaveDisciplineAndRewardRequest {

    @NotNull(message = "EmployeeId không được để trống")
    private Integer employeeId;

    @NotBlank(message = "Loại bản ghi không được để trống (REWARD hoặc DISCIPLINE)")
    private String recordType;

    @NotBlank(message = "Hình thức khen thưởng/kỷ luật không được để trống")
    private String category;

    @NotBlank(message = "Số quyết định không được để trống")
    private String decisionNumber;

    @NotNull(message = "Ngày ra quyết định không được để trống")
    private LocalDate decisionDate;

    @NotNull(message = "Ngày có hiệu lực không được để trống")
    private LocalDate effectiveDate;

    private LocalDate expirationDate; // Có thể null với Khen thưởng

    @NotBlank(message = "Lý do khen thưởng hoặc vi phạm không được để trống")
    private String reason;

    private String signerName;

    private String attachmentUrl;
}
