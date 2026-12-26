package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;

public record SeparatedEmployeeDTO(
        Integer employeeId,
        String employeeCode,
        String fullName,
        String unitName,
        String leaveType,
        LocalDate leaveDate,
        String decisionNumber) {
}
