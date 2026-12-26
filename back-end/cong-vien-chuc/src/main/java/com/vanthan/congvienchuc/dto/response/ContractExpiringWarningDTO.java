package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContractExpiringWarningDTO {
    private Integer contractId;
    private Integer employeeId;
    private String employeeCode;
    private String birthName;
    private String unitName;
    private String currentPosition;
    private String contractNumber;
    private String contractType;
    private String contractTypeName;
    private LocalDate effectiveDate;
    private LocalDate expirationDate;
    private Long daysRemaining; // Số ngày còn lại (âm nếu đã quá hạn)
    private String warningLevel; // EXPIRED, EXPIRING_30, EXPIRING_60, ACTIVE, INDEFINITE
    private String status;
    private String signerName;
}
