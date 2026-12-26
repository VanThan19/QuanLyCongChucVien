package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;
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
public class RetiringSoonEmployeeDTO {

    private Integer employeeId;
    private String employeeCode;
    private String birthName;
    private String gender;
    private LocalDate dateOfBirth;
    private Integer unitId;
    private String unitName;
    private String currentPosition;
    private String civilServiceRank;
    private String highestQualification;
    private int currentAge;
    private String retirementAgeLabel;  // Ví dụ: 61 tuổi 6 tháng
    private LocalDate retirementDate;   // Ngày 01 của tháng liền sau tháng đủ tuổi
    private int yearsLeft;              // 0: đã đến tuổi, 1: trong 1 năm tới, 2: trong 2 năm tới...
    private String timeLeftLabel;
}

