package com.vanthan.congvienchuc.dto.response;

import java.time.LocalDate;

/**
 * Một việc đến hạn cần xử lý.
 *
 * @param type          PAY_RISE, CONTRACT hoặc RETIREMENT
 * @param daysRemaining số âm là đã quá hạn
 */
public record ReminderDTO(
        String type,
        Integer employeeId,
        String employeeCode,
        String fullName,
        String unitName,
        String title,
        LocalDate dueDate,
        long daysRemaining) {
}
