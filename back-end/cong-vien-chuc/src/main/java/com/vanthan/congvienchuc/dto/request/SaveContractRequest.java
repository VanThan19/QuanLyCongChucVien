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
public class SaveContractRequest {

    @NotNull(message = "EmployeeId không được để trống")
    private Integer employeeId;

    @NotBlank(message = "Số hợp đồng không được để trống")
    private String contractNumber;

    @NotBlank(message = "Loại hợp đồng không được để trống (XAC_DINH_THOI_HAN, KHONG_XAC_DINH_THOI_HAN)")
    private String contractType;

    @NotNull(message = "Ngày ký không được để trống")
    private LocalDate signDate;

    @NotNull(message = "Ngày có hiệu lực không được để trống")
    private LocalDate effectiveDate;

    private LocalDate expirationDate;

    private String positionTitle;

    private String signerName;

    private String signerPosition;

    private String attachmentUrl;

    private String notes;

    private String status; // Mặc định là ACTIVE
}
