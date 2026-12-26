package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractDTO {
    private Integer contractId;
    private Integer employeeId;
    private String employeeCode;
    private String birthName;
    private String unitName;
    private String contractNumber;
    private String contractType;
    private String contractTypeName; // Tên hiển thị tiếng Việt
    private LocalDate signDate;
    private LocalDate effectiveDate;
    private LocalDate expirationDate;
    private String positionTitle;
    private String signerName;
    private String signerPosition;
    private String attachmentUrl;
    private String notes;
    private String status;
    private LocalDateTime createdAt;
}
