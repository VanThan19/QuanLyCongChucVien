package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;

/**
 * Nhiệm kỳ hiện tại của một người giữ chức vụ quản lý.
 *
 * @param status          EXPIRED, DUE_SOON, ACTIVE hoặc NO_DATE
 * @param retirementDate  ngày nghỉ hưu, dùng làm mốc khi kéo dài thay vì bổ nhiệm lại
 * @param suggestExtend   còn dưới 24 tháng đến tuổi nghỉ hưu khi hết nhiệm kỳ
 */
public record AppointmentDTO(Integer employeeId, String employeeCode, String fullName, String unitName,
        String position, LocalDate appointmentDate, LocalDate termEnd, LocalDate retirementDate, String status,
        boolean suggestExtend) {}
