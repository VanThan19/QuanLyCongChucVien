package com.vanthan.congvienchuc.dto;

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
    private int retirementAge;
    private int retirementYear;
    private int yearsLeft;
}

