package com.vanthan.congvienchuc.service;

import java.time.LocalDate;

/** Mốc nâng bậc lương sắp tới của một cán bộ, kèm các số liệu dùng để tính. */
public record PayRiseForecast(LocalDate gradeStart, String rankName, int cycleYears, boolean atMaxGrade,
        int postponedMonths, String postponementNote, boolean dismissed) {

    /** Ngày đến hạn khi cộng thêm số tháng kéo dài giả định. */
    public LocalDate dueDate(int extraMonths) {
        return gradeStart.plusYears(cycleYears).plusMonths(postponedMonths + extraMonths);
    }
}
